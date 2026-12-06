"use client";
import clsx from "clsx";
import { ArrowRight, Briefcase, Building2, Check, ExternalLink, GraduationCap, Loader2, MailCheck, MailQuestion, MailX, MapPin, Plus, Search, Users } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { emailData } from "@/lib/data";
import { emailCandidates } from "@/lib/email-core.mjs";
import { useStore } from "@/lib/store";
import { tagLabel } from "@/lib/taxonomy";
import type { EmailCandidate, EmailResult, EmailStatus, Match } from "@/lib/types";
import { Avatar, Button, Chip, Drawer, ScoreThread, toast } from "./ui";

const STATUS_UI: Record<EmailStatus, { label: string; cls: string; icon: React.ReactNode }> = {
  valid: { label: "Verified", cls: "bg-leaf-soft text-leaf", icon: <MailCheck size={13} /> },
  catch_all: { label: "Catch-all domain", cls: "bg-marigold-soft text-marigold-ink", icon: <MailQuestion size={13} /> },
  unknown: { label: "MX ok · unconfirmed", cls: "bg-marigold-soft text-marigold-ink", icon: <MailQuestion size={13} /> },
  unchecked: { label: "Pattern guess", cls: "bg-paper-2 text-ink-2", icon: <MailQuestion size={13} /> },
  invalid: { label: "Rejected", cls: "bg-vermilion-soft text-vermilion", icon: <MailX size={13} /> },
  no_mx: { label: "No mail server", cls: "bg-vermilion-soft text-vermilion", icon: <MailX size={13} /> },
};

export function getEmailResult(m: Match): EmailResult {
  const r = emailData.results[m.founder.id];
  if (r) return r;
  const candidates = emailCandidates(m.founder.firstName, m.founder.lastName, m.company.domain ?? "") as EmailCandidate[];
  return {
    founderId: m.founder.id,
    domain: m.company.domain ?? "",
    mx: [],
    catchAll: null,
    best: candidates[0]?.email ?? null,
    confidence: 0.3,
    status: "unchecked",
    candidates,
    method: "patterns",
  };
}

export function EmailBadge({ status }: { status: EmailStatus }) {
  const s = STATUS_UI[status];
  return <span className={clsx("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11.5px] font-medium", s.cls)}>{s.icon}{s.label}</span>;
}

function EmailPanel({ m }: { m: Match }) {
  const [res, setRes] = useState<EmailResult>(() => getEmailResult(m));
  const [busy, setBusy] = useState(false);
  async function check() {
    setBusy(true);
    try {
      const r = await fetch("/api/verify-email", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ firstName: m.founder.firstName, lastName: m.founder.lastName, domain: m.company.domain }),
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error);
      setRes({ ...j, founderId: m.founder.id });
      toast(j.mx?.length ? `MX found: ${j.provider ?? j.mx[0]}` : j.status === "unchecked" ? "DNS lookups aren't available on this server" : "No mail server for this domain", j.mx?.length ? "ok" : "warn");
    } catch (e) {
      toast(`Check failed: ${(e as Error).message}`, "err");
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="card p-4">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="label !text-ink-2">Finding their email</h3>
        <Button variant="secondary" size="sm" onClick={check} disabled={busy || !m.company.domain}>
          {busy ? <Loader2 size={13} className="animate-spin" /> : <Search size={13} />} Check domain
        </Button>
      </div>
      <div className="flex items-center justify-between rounded-xl bg-paper px-3 py-2">
        <div>
          <div className="font-mono text-[13.5px] font-semibold">{res.best ?? "—"}</div>
          <div className="text-[11.5px] text-ink-3">
            best guess · {Math.round(res.confidence * 100)}% confidence · {res.method}
          </div>
        </div>
        <EmailBadge status={res.status} />
      </div>
      {res.mx.length > 0 && <div className="mt-2 font-mono text-[11px] text-ink-3">MX: {res.mx.slice(0, 2).join(", ")}</div>}
      <details className="mt-2 text-[12.5px]">
        <summary className="cursor-pointer text-ink-3 hover:text-ink">All {res.candidates.length} patterns tried</summary>
        <div className="mt-2 space-y-1">
          {res.candidates.map((c) => (
            <div key={c.email} className="flex items-center justify-between gap-2">
              <span className="font-mono text-[12px]">{c.email}</span>
              <span className="flex items-center gap-2">
                <span className="font-mono text-[11px] text-ink-3">{Math.round(c.prior * 100)}%</span>
                {c.status && c.status !== "unchecked" && <EmailBadge status={c.status} />}
              </span>
            </div>
          ))}
        </div>
      </details>
    </section>
  );
}

export function FounderDrawer({ m, onClose }: { m: Match | null; onClose: () => void }) {
  const router = useRouter();
  const { shortlist, toggleShortlist, setActiveDraft } = useStore();
  return (
    <Drawer open={!!m} onClose={onClose} width={600}>
      {m && (
        <div className="space-y-4 p-6 pt-7">
          <div className="flex items-start gap-4 pr-10">
            <Avatar name={m.founder.name} size={58} />
            <div className="min-w-0">
              <h2 className="font-display text-[28px] leading-tight">{m.founder.name}</h2>
              <div className="text-[14px] text-ink-2">
                {m.founder.role} · <span className="font-medium text-ink">{m.company.name}</span>
              </div>
              <div className="mt-1.5 flex flex-wrap items-center gap-3 text-[12.5px] text-ink-3">
                <span className="inline-flex items-center gap-1"><MapPin size={12} />{m.company.city}</span>
                {m.company.website && (
                  <a className="inline-flex items-center gap-1 hover:text-teal" href={m.company.website} target="_blank" rel="noreferrer">
                    {m.company.domain} <ExternalLink size={11} />
                  </a>
                )}
                <a
                  className="inline-flex items-center gap-1 hover:text-teal"
                  href={`https://www.linkedin.com/search/results/people/?keywords=${encodeURIComponent(`${m.founder.name} ${m.company.name}`)}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  Find on LinkedIn <ExternalLink size={11} />
                </a>
              </div>
            </div>
          </div>

          <section className="card p-4">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="label !text-ink-2">Why you match</h3>
              <ScoreThread score={m.score} />
            </div>
            {m.reasons.length === 0 ? (
              <p className="text-[13.5px] text-ink-3">No overlap found yet. Add more to your background to see connections.</p>
            ) : (
              <ul className="space-y-2">
                {m.reasons.map((r, i) => (
                  <li key={i} className="flex items-start gap-3">
                    <Chip kind={r.kind} className="shrink-0">{r.label}</Chip>
                    <span className="flex-1 pt-0.5 text-[13.5px] text-ink-2">{r.detail}</span>
                    <span className="pt-0.5 font-mono text-[11.5px] text-ink-3">+{r.points}</span>
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-3 border-t border-line pt-2 text-[11.5px] text-ink-3">
              <span className="font-medium text-ink-2">Shared</span> facts (school, company, city, interests) can be used in your email; the rest only affect ranking.
            </p>
          </section>

          <section className="card p-4">
            <h3 className="label mb-3 !text-ink-2">Background</h3>
            <p className="text-[14px] leading-relaxed text-ink">{m.founder.bio}</p>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <div>
                <div className="mb-1.5 flex items-center gap-1.5 text-[12px] font-semibold text-ink-2"><GraduationCap size={13} /> Education</div>
                {m.founder.education.length ? (
                  <div className="flex flex-wrap gap-1">{m.founder.education.map((e) => <Chip key={e} kind="school">{e}</Chip>)}</div>
                ) : (
                  <span className="text-[12.5px] text-ink-3">Not found in public sources</span>
                )}
              </div>
              <div>
                <div className="mb-1.5 flex items-center gap-1.5 text-[12px] font-semibold text-ink-2"><Briefcase size={13} /> Before {m.company.name}</div>
                {m.founder.past.length ? (
                  <div className="flex flex-wrap gap-1">{m.founder.past.map((e) => <Chip key={e} kind="company">{e}</Chip>)}</div>
                ) : (
                  <span className="text-[12.5px] text-ink-3">Not found in public sources</span>
                )}
              </div>
            </div>
          </section>

          <section className="card p-4">
            <h3 className="label mb-3 !text-ink-2">The company</h3>
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-paper-2 text-teal"><Building2 size={18} /></span>
              <div className="min-w-0">
                <div className="font-medium">{m.company.name} <span className="font-normal text-ink-3">— {m.company.oneLiner}</span></div>
                {m.company.description && <p className="mt-1 text-[13px] leading-relaxed text-ink-2">{m.company.description.slice(0, 280)}{m.company.description.length > 280 ? "…" : ""}</p>}
              </div>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {[
                ["Stage", m.company.stage],
                ["Founded", m.company.founded],
                ["Team", m.company.teamSize ? `~${m.company.teamSize}` : "—"],
                ["Hiring", m.company.hiring == null ? "—" : m.company.hiring ? "Yes" : "Not listed"],
              ].map(([k, v]) => (
                <div key={String(k)} className="rounded-xl bg-paper px-3 py-2">
                  <div className="label">{k}</div>
                  <div className="text-[13.5px] font-medium">{v}</div>
                </div>
              ))}
            </div>
            <div className="mt-3 flex flex-wrap gap-1">
              {m.company.tags.map((t) => <Chip key={t}>{tagLabel(t)}</Chip>)}
              {m.company.ycBatch && <Chip kind="hiring">YC {m.company.ycBatch}</Chip>}
            </div>
            <div className="mt-3 rounded-xl border border-dashed border-marigold/50 bg-marigold-soft/40 px-3 py-2 text-[13px] text-ink-2">
              <span className="font-semibold text-marigold-ink">Why it&apos;s in the database: </span>
              {m.company.why}
            </div>
            <div className="mt-2 flex flex-wrap gap-x-3 text-[11.5px] text-ink-3">
              Sources:
              {[...new Set([...m.founder.sources, ...m.company.sources])].map((s) => (
                <a key={s} href={s} target="_blank" rel="noreferrer" className="underline decoration-line-2 hover:text-teal">
                  {new URL(s).hostname.replace("www.", "")}
                </a>
              ))}
            </div>
          </section>

          <EmailPanel m={m} />

          <div className="sticky bottom-0 -mx-6 flex items-center gap-2 border-t border-line bg-paper/95 px-6 py-3 backdrop-blur">
            <Button
              variant={shortlist.includes(m.founder.id) ? "secondary" : "secondary"}
              onClick={() => toggleShortlist(m.founder.id)}
            >
              {shortlist.includes(m.founder.id) ? <Check size={15} className="text-teal" /> : <Plus size={15} />}
              {shortlist.includes(m.founder.id) ? "Shortlisted" : "Shortlist"}
            </Button>
            <Button
              className="ml-auto"
              onClick={() => {
                toggleShortlist(m.founder.id, true);
                setActiveDraft(m.founder.id);
                router.push("/drafts");
              }}
            >
              Write the email <ArrowRight size={15} />
            </Button>
          </div>
        </div>
      )}
    </Drawer>
  );
}

export function FounderMini({ m }: { m: Match }) {
  return (
    <div className="flex items-center gap-3">
      <Avatar name={m.founder.name} size={34} />
      <div className="min-w-0">
        <div className="truncate text-[14px] font-semibold">{m.founder.name}</div>
        <div className="truncate text-[12px] text-ink-3">
          {m.founder.role.replace(/^Co-founder & /, "")} · {m.company.name}
        </div>
      </div>
    </div>
  );
}

export const PeopleIcon = Users;
