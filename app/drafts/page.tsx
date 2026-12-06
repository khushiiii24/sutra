"use client";
import clsx from "clsx";
import {
  AlertTriangle, Check, Copy, Cpu, ExternalLink, Loader2, Mail, Paperclip, RefreshCw, Send, ShieldCheck, Sparkles, Trash2, Wand2,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { EmailBadge, FounderDrawer, getEmailResult } from "@/components/FounderDrawer";
import { useAppStatus } from "@/components/Header";
import { Avatar, Button, Chip, Empty, LinkButton, PageHeader, toast } from "@/components/ui";
import { buildFacts, truthCheck } from "@/lib/grounding";
import { useHydrated, useStore } from "@/lib/store";
import { templateDraft } from "@/lib/templates";
import { useMatches } from "@/lib/useMatches";
import type { Draft, Match, Tone } from "@/lib/types";

const TONES: { id: Tone; label: string; hint: string }[] = [
  { id: "warm", label: "Warm", hint: "~100 words, friendly" },
  { id: "concise", label: "Concise", hint: "~60 words, direct" },
  { id: "bold", label: "Bold", hint: "offers a trial task" },
];

async function generate(m: Match, tone: Tone, profile: NonNullable<ReturnType<typeof useStore.getState>["profile"]>): Promise<Draft> {
  const facts = buildFacts(profile, m);
  const fallback = templateDraft(profile, m, tone);
  try {
    const r = await fetch("/api/draft", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ facts, tone, fallback }),
    });
    const j = await r.json();
    return {
      subject: j.subject,
      body: j.body,
      method: j.method,
      model: j.model,
      tone,
      createdAt: Date.now(),
      factsUsed: j.method === "template" ? fallback.factsUsed : [...facts.overlaps, ...facts.angles.slice(0, 2)],
      note: j.note,
    };
  } catch {
    return { ...fallback, method: "template", tone, createdAt: Date.now(), note: "Offline — used the grounded template." };
  }
}

export default function Drafts() {
  const hydrated = useHydrated();
  const status = useAppStatus();
  const store = useStore();
  const { profile, shortlist, drafts, outreach, activeDraftId, setActiveDraft, saveDraft, updateDraft, toggleShortlist, moveTo, updateOutreach, setProfile, resume } = store;
  const { byId } = useMatches();
  const [tone, setTone] = useState<Tone>("warm");
  const [busyIds, setBusyIds] = useState<string[]>([]);
  const [batch, setBatch] = useState<{ done: number; total: number } | null>(null);
  const [sending, setSending] = useState(false);
  const [attach, setAttach] = useState(true);
  const [peek, setPeek] = useState<Match | null>(null);
  const [emailInput, setEmailInput] = useState("");
  const [override, setOverride] = useState(false);
  useEffect(() => setOverride(false), [activeDraftId]);
  const bodyRef = useRef<HTMLTextAreaElement>(null);

  const people = useMemo(
    () => shortlist.map((id) => byId.get(id)).filter(Boolean).sort((a, b) => b!.raw - a!.raw) as Match[],
    [shortlist, byId]
  );
  const activeId = activeDraftId && shortlist.includes(activeDraftId) ? activeDraftId : people[0]?.founder.id;
  const m = activeId ? byId.get(activeId) : undefined;
  const d = activeId ? drafts[activeId] : undefined;
  const o = activeId ? outreach[activeId] : undefined;
  const facts = useMemo(() => (m && profile ? buildFacts(profile, m) : null), [m, profile]);
  const check = useMemo(() => (d && facts ? truthCheck(`${d.subject}\n${d.body}`, facts) : null), [d, facts]);
  const emailRes = m ? getEmailResult(m) : null;

  useEffect(() => {
    if (bodyRef.current) {
      bodyRef.current.style.height = "auto";
      bodyRef.current.style.height = bodyRef.current.scrollHeight + 4 + "px";
    }
  }, [d?.body, activeId]);

  if (!hydrated) return null;
  if (!profile)
    return <Empty icon={<Mail size={24} />} title="No background yet" body="Add your background first so Sutra knows what you have in common." action={<LinkButton href="/onboard">Add my background</LinkButton>} />;
  if (!people.length)
    return (
      <Empty
        icon={<Mail size={24} />}
        title="Shortlist a few founders first"
        body="Pick the people you want to write to on the People screen. Quality over quantity: 5–10 good emails beat 100 generic ones."
        action={<LinkButton href="/people">Go to People</LinkButton>}
      />
    );

  async function one(id: string, t = tone) {
    const mm = byId.get(id);
    if (!mm || !profile) return;
    setBusyIds((x) => [...x, id]);
    const draft = await generate(mm, t, profile);
    saveDraft(id, draft);
    setBusyIds((x) => x.filter((y) => y !== id));
    if (draft.note && status?.llm.available) toast(draft.note, "warn");
  }

  async function all() {
    const todo = people.filter((p) => !drafts[p.founder.id]).map((p) => p.founder.id);
    if (!todo.length) return toast("Every shortlisted founder already has a draft.");
    setBatch({ done: 0, total: todo.length });
    for (let i = 0; i < todo.length; i++) {
      await one(todo[i]);
      setBatch({ done: i + 1, total: todo.length });
    }
    setBatch(null);
    toast(`Drafted ${todo.length} email${todo.length > 1 ? "s" : ""}. Review each before sending.`);
  }

  const sentToday = Object.values(outreach).flatMap((x) => x.events).filter((e) => e.type === "sent" && e.at > Date.now() - 864e5).length;
  const cap = status?.send.dailyCap ?? 25;

  async function send() {
    if (!m || !d || !profile) return;
    if (!profile.email) return toast("Add your email first — test sends go to you.", "warn");
    if (sentToday >= cap) return toast(`Daily cap of ${cap} reached. Good outreach is slow outreach.`, "warn");
    setSending(true);
    try {
      const r = await fetch("/api/send", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          intendedTo: emailRes?.best ?? `${m.founder.firstName.toLowerCase()}@${m.company.domain}`,
          senderName: profile.name,
          senderEmail: profile.email,
          subject: d.subject,
          body: d.body,
          attachment: attach && resume?.dataUrl ? { filename: resume.fileName, dataUrl: resume.dataUrl } : undefined,
        }),
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error);
      moveTo(m.founder.id, "sent", j.safeMode ? `Test send to ${j.to}` : `Sent to ${j.to}`);
      updateOutreach(m.founder.id, { previewUrl: j.previewUrl, sentTo: j.to });
      toast(
        <span>
          Sent to <b>{j.to}</b>
          {j.previewUrl && (
            <>
              {" · "}
              <a href={j.previewUrl} target="_blank" rel="noreferrer" className="underline">open preview</a>
            </>
          )}
        </span>
      );
      const next = people.find((p) => p.founder.id !== m.founder.id && (!outreach[p.founder.id] || outreach[p.founder.id].status === "drafted"));
      if (next) setActiveDraft(next.founder.id);
    } catch (e) {
      toast((e as Error).message, "err");
    } finally {
      setSending(false);
    }
  }

  const words = d ? d.body.trim().split(/\s+/).length : 0;
  const isSent = o && o.status !== "drafted";

  return (
    <div>
      <PageHeader
        eyebrow="Step 3 of 4"
        title={<>Review, edit, <span className="italic">send</span></>}
        sub="Each draft only uses facts from your profile and theirs. The truth check re-runs as you type."
        right={
          <div className="flex items-center gap-2">
            <div className="flex rounded-full border border-line-2 bg-card p-0.5">
              {TONES.map((t) => (
                <button
                  key={t.id}
                  title={t.hint}
                  onClick={() => setTone(t.id)}
                  className={clsx("rounded-full px-3 py-1.5 text-[13px] font-medium", tone === t.id ? "bg-ink text-paper" : "text-ink-2 hover:text-ink")}
                >
                  {t.label}
                </button>
              ))}
            </div>
            <Button onClick={all} disabled={!!batch}>
              {batch ? <Loader2 size={15} className="animate-spin" /> : <Wand2 size={15} />}
              {batch ? `Drafting ${batch.done}/${batch.total}` : "Draft all"}
            </Button>
          </div>
        }
      />

      <div className="grid gap-5 lg:grid-cols-[300px_1fr]">
        {/* queue */}
        <aside className="card h-fit overflow-hidden lg:sticky lg:top-24">
          <div className="flex items-center justify-between border-b border-line px-4 py-2.5">
            <span className="label">Queue · {people.length}</span>
            <span className="font-mono text-[11px] text-ink-3">{sentToday}/{cap} sent today</span>
          </div>
          <div className="max-h-[62vh] overflow-y-auto scroll-thin">
            {people.map((p) => {
              const id = p.founder.id;
              const st = outreach[id]?.status;
              const busy = busyIds.includes(id);
              return (
                <button
                  key={id}
                  onClick={() => setActiveDraft(id)}
                  className={clsx(
                    "flex w-full items-center gap-3 border-b border-line/60 px-4 py-2.5 text-left transition-colors last:border-0",
                    id === activeId ? "bg-teal-soft/50" : "hover:bg-paper"
                  )}
                >
                  <Avatar name={p.founder.name} size={32} />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[13.5px] font-semibold">{p.founder.name}</div>
                    <div className="truncate text-[12px] text-ink-3">{p.company.name}</div>
                  </div>
                  {busy ? (
                    <Loader2 size={14} className="animate-spin text-teal" />
                  ) : st && st !== "drafted" ? (
                    <span className="rounded-full bg-indigo-soft px-2 py-0.5 text-[10.5px] font-semibold text-indigo">SENT</span>
                  ) : drafts[id] ? (
                    <span className="h-2 w-2 rounded-full bg-marigold" title="Draft ready" />
                  ) : (
                    <span className="h-2 w-2 rounded-full border border-ink-3" title="No draft yet" />
                  )}
                </button>
              );
            })}
          </div>
        </aside>

        {/* editor */}
        {m && (
          <section className="min-w-0 space-y-4">
            <div className="card p-4">
              <div className="flex flex-wrap items-center gap-3">
                <button onClick={() => setPeek(m)} className="flex min-w-0 items-center gap-3 text-left">
                  <Avatar name={m.founder.name} size={42} />
                  <div className="min-w-0">
                    <div className="font-display text-[20px] leading-tight hover:underline">{m.founder.name}</div>
                    <div className="truncate text-[13px] text-ink-3">{m.founder.role} · {m.company.name}</div>
                  </div>
                </button>
                <div className="ml-auto flex flex-wrap gap-1">
                  {m.reasons.filter((r) => r.shared).slice(0, 3).map((r, i) => <Chip key={i} kind={r.kind}>{r.label}</Chip>)}
                </div>
              </div>
            </div>

            {!d ? (
              <div className="card flex flex-col items-center px-6 py-14 text-center">
                <Sparkles className="mb-3 text-marigold" size={26} />
                <h3 className="font-display text-[22px]">No draft yet for {m.founder.firstName}</h3>
                <p className="mt-1 max-w-md text-[14px] text-ink-2">
                  {status?.llm.available
                    ? `Sutra will write it with ${status.llm.model} running on your machine, then check every fact.`
                    : "No local model detected, so Sutra will use its grounded template. Start Ollama for AI-written drafts."}
                </p>
                <Button className="mt-5" onClick={() => one(m.founder.id)} disabled={busyIds.includes(m.founder.id)}>
                  {busyIds.includes(m.founder.id) ? <Loader2 size={15} className="animate-spin" /> : <Wand2 size={15} />} Write draft
                </Button>
              </div>
            ) : (
              <div className="card overflow-hidden">
                <div className="space-y-0 divide-y divide-line">
                  <div className="flex flex-wrap items-center gap-2 px-5 py-3 text-[13.5px]">
                    <span className="w-14 text-ink-3">To</span>
                    <span className="font-mono text-[13px]">{emailRes?.best ?? "—"}</span>
                    {emailRes && <EmailBadge status={emailRes.status} />}
                    {status?.send.safeMode !== false && (
                      <span className="ml-auto inline-flex items-center gap-1.5 rounded-full bg-marigold-soft px-2.5 py-1 text-[12px] text-marigold-ink">
                        <ShieldCheck size={13} /> Delivered to {profile.email || "you"} instead
                      </span>
                    )}
                  </div>
                  {!profile.email && (
                    <div className="flex flex-wrap items-center gap-2 bg-marigold-soft/40 px-5 py-2.5 text-[13px]">
                      <AlertTriangle size={14} className="text-marigold-ink" />
                      <span>Add your email so test sends can reach you:</span>
                      <input className="field !w-64 !py-1.5" placeholder="you@gmail.com" value={emailInput} onChange={(e) => setEmailInput(e.target.value)} />
                      <Button size="sm" disabled={!/^\S+@\S+\.\S+$/.test(emailInput)} onClick={() => setProfile({ ...profile, email: emailInput })}>Save</Button>
                    </div>
                  )}
                  <div className="flex items-center gap-2 px-5 py-2.5">
                    <span className="w-14 text-[13.5px] text-ink-3">Subject</span>
                    <input
                      className="flex-1 bg-transparent py-1 text-[15px] font-medium outline-none"
                      value={d.subject}
                      onChange={(e) => updateDraft(m.founder.id, { subject: e.target.value })}
                    />
                  </div>
                  <div className="px-5 py-4">
                    <textarea
                      ref={bodyRef}
                      value={d.body}
                      onChange={(e) => updateDraft(m.founder.id, { body: e.target.value })}
                      className="min-h-[260px] w-full resize-none bg-transparent font-sans text-[15px] leading-[1.7] text-ink outline-none"
                      spellCheck
                    />
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-3 border-t border-line bg-paper-2/40 px-5 py-2.5 text-[12px] text-ink-3">
                  <span className={clsx("font-mono", words > 140 ? "text-vermilion" : "")}>{words} words</span>
                  <span>·</span>
                  <span className="inline-flex items-center gap-1">
                    <Cpu size={12} /> {d.method === "llm" ? `written by ${d.model}` : "grounded template"}
                  </span>
                  {d.editedAt && <span>· edited</span>}
                  {check && (
                    <span className={clsx("inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-medium", check.ok ? "bg-leaf-soft text-leaf" : "bg-vermilion-soft text-vermilion")}>
                      {check.ok ? <Check size={12} /> : <AlertTriangle size={12} />}
                      {check.ok ? `truth check · ${check.checked.length} facts verified` : `not in either profile: ${check.unknown.slice(0, 3).join(", ")}`}
                    </span>
                  )}
                  {resume?.dataUrl && (
                    <label className="ml-auto inline-flex cursor-pointer items-center gap-1.5">
                      <input type="checkbox" checked={attach} onChange={(e) => setAttach(e.target.checked)} className="accent-teal" />
                      <Paperclip size={12} /> attach {resume.fileName}
                    </label>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2 border-t border-line px-5 py-3">
                  <Button variant="ghost" size="sm" onClick={() => one(m.founder.id)} disabled={busyIds.includes(m.founder.id)}>
                    {busyIds.includes(m.founder.id) ? <Loader2 size={14} className="animate-spin" /> : <RefreshCw size={14} />} Regenerate ({tone})
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      navigator.clipboard.writeText(`Subject: ${d.subject}\n\n${d.body}`);
                      toast("Copied to clipboard");
                    }}
                  >
                    <Copy size={14} /> Copy
                  </Button>
                  <Button variant="danger" size="sm" onClick={() => toggleShortlist(m.founder.id, false)}>
                    <Trash2 size={14} /> Remove
                  </Button>
                  <div className="ml-auto flex items-center gap-2">
                    {isSent && o?.previewUrl && (
                      <a href={o.previewUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[13px] text-indigo hover:underline">
                        Preview <ExternalLink size={12} />
                      </a>
                    )}
                    {!isSent && (
                      <Button variant="secondary" size="md" onClick={() => moveTo(m.founder.id, "sent", "Marked as sent manually")}>
                        <Check size={15} /> Mark sent
                      </Button>
                    )}
                    <Button onClick={() => { if (check && !check.ok && !override) { setOverride(true); return toast(`Truth check flagged: ${check.unknown.join(", ")}. Fix it, or click send again to send anyway.`, "warn"); } send(); }} disabled={sending}>
                      {sending ? <Loader2 size={15} className="animate-spin" /> : <Send size={15} />}
                      {isSent ? "Send test again" : "Send test to me"}
                    </Button>
                  </div>
                </div>
              </div>
            )}

            {d && check && facts && (
              <div className="grid gap-4 md:grid-cols-2">
                <div className={clsx("card p-4", check.ok ? "" : "border-vermilion/40")}>
                  <div className="mb-2 flex items-center gap-2">
                    {check.ok ? (
                      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-leaf-soft text-leaf"><Check size={14} /></span>
                    ) : (
                      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-vermilion-soft text-vermilion"><AlertTriangle size={13} /></span>
                    )}
                    <h3 className="text-[14px] font-semibold">
                      {check.ok ? "Truth check passed" : `${check.unknown.length} thing${check.unknown.length > 1 ? "s" : ""} not backed by either profile`}
                    </h3>
                  </div>
                  {!check.ok && (
                    <div className="mb-2 flex flex-wrap gap-1">
                      {check.unknown.map((u) => <Chip key={u} kind="city" className="!bg-vermilion-soft">{u}</Chip>)}
                    </div>
                  )}
                  <p className="text-[12.5px] text-ink-3">
                    {check.ok
                      ? `All ${check.checked.length} names, schools, companies and numbers appear in your profile or theirs.`
                      : "Edit these out, add them to your background if they're true, or regenerate."}
                  </p>
                  {check.checked.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1">
                      {check.checked.slice(0, 12).map((c) => (
                        <span key={c} className="rounded-full bg-leaf-soft/60 px-2 py-0.5 text-[11px] text-leaf">{c}</span>
                      ))}
                    </div>
                  )}
                </div>
                <div className="card p-4">
                  <h3 className="mb-2 text-[14px] font-semibold">What the writer was allowed to use</h3>
                  <ul className="space-y-1.5 text-[13px] text-ink-2">
                    {facts.overlaps.map((x) => (
                      <li key={x} className="flex gap-2"><span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-teal" />{x}</li>
                    ))}
                    {facts.overlaps.length === 0 && <li className="text-ink-3">No shared background — the email leads with why this company.</li>}
                    {facts.angles.slice(0, 3).map((x) => (
                      <li key={x} className="flex gap-2"><span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-marigold" />{x}</li>
                    ))}
                    {facts.user.projects[0] && (
                      <li className="flex gap-2"><span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-indigo" />Your project: {facts.user.projects[0].name}</li>
                    )}
                  </ul>
                  <Link href="/onboard" className="mt-3 inline-block text-[12.5px] font-medium text-teal hover:underline">Edit my background →</Link>
                </div>
              </div>
            )}
          </section>
        )}
      </div>
      <FounderDrawer m={peek} onClose={() => setPeek(null)} />
    </div>
  );
}
