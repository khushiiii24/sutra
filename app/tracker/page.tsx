"use client";
import clsx from "clsx";
import { Bell, CalendarClock, Download, KanbanSquare, Mail, MessageSquare, Phone, Send, StickyNote, X } from "lucide-react";
import { useMemo, useState } from "react";
import { Avatar, Button, Drawer, Empty, LinkButton, PageHeader, Stat, toast } from "@/components/ui";
import { useHydrated, useStore } from "@/lib/store";
import { followUpDraft } from "@/lib/templates";
import { useMatches } from "@/lib/useMatches";
import type { Match, Outreach, OutreachStatus } from "@/lib/types";

const COLS: { id: OutreachStatus; label: string; dot: string; hint: string }[] = [
  { id: "drafted", label: "Drafted", dot: "bg-marigold", hint: "written, not sent" },
  { id: "sent", label: "Sent", dot: "bg-indigo", hint: "waiting to hear back" },
  { id: "replied", label: "Replied", dot: "bg-teal", hint: "they wrote back" },
  { id: "call", label: "Call booked", dot: "bg-leaf", hint: "a chat is on the calendar" },
  { id: "closed", label: "Closed", dot: "bg-ink-3", hint: "offer, no, or not now" },
];

const rel = (t: number) => {
  const d = Math.round((t - Date.now()) / 864e5);
  if (d === 0) return "today";
  if (d === 1) return "tomorrow";
  if (d === -1) return "yesterday";
  return d > 0 ? `in ${d}d` : `${-d}d ago`;
};
const fmt = (t: number) => new Date(t).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

const EVENT_ICON: Record<string, React.ReactNode> = {
  drafted: <StickyNote size={13} />,
  sent: <Send size={13} />,
  replied: <MessageSquare size={13} />,
  call: <Phone size={13} />,
  closed: <X size={13} />,
  note: <StickyNote size={13} />,
  followup: <Bell size={13} />,
};

function Card({ m, o, onOpen }: { m: Match; o: Outreach; onOpen: () => void }) {
  const due = o.followUpAt && o.status === "sent";
  const overdue = due && o.followUpAt! < Date.now();
  const last = o.events[o.events.length - 1];
  return (
    <div
      draggable
      onDragStart={(e) => e.dataTransfer.setData("text/plain", m.founder.id)}
      onClick={onOpen}
      className="card cursor-grab p-3 transition-shadow hover:shadow-[var(--shadow-lift)] active:cursor-grabbing"
    >
      <div className="flex items-center gap-2.5">
        <Avatar name={m.founder.name} size={30} />
        <div className="min-w-0 flex-1">
          <div className="truncate text-[13.5px] font-semibold">{m.founder.name}</div>
          <div className="truncate text-[11.5px] text-ink-3">{m.company.name}</div>
        </div>
      </div>
      <div className="mt-2 flex items-center justify-between text-[11px] text-ink-3">
        <span>{last ? `${last.type} ${rel(last.at)}` : ""}</span>
        {due && (
          <span className={clsx("inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 font-medium", overdue ? "bg-vermilion-soft text-vermilion" : "bg-paper-2 text-ink-2")}>
            <CalendarClock size={11} /> {overdue ? "follow up" : rel(o.followUpAt!)}
          </span>
        )}
        {o.outcome && <span className="rounded-full bg-paper-2 px-1.5 py-0.5">{o.outcome}</span>}
      </div>
    </div>
  );
}

export default function Tracker() {
  const hydrated = useHydrated();
  const { outreach, moveTo, updateOutreach, logEvent, profile, drafts } = useStore();
  const { byId } = useMatches();
  const [openId, setOpenId] = useState<string | null>(null);
  const [over, setOver] = useState<OutreachStatus | null>(null);
  const [note, setNote] = useState("");

  const rows = useMemo(
    () => Object.values(outreach).map((o) => ({ o, m: byId.get(o.founderId) })).filter((x) => x.m) as { o: Outreach; m: Match }[],
    [outreach, byId]
  );

  if (!hydrated) return null;
  if (!rows.length)
    return (
      <Empty
        icon={<KanbanSquare size={24} />}
        title="Nothing to track yet"
        body="Once you draft or send an email, it shows up here so you can see who replied and who needs a nudge."
        action={<LinkButton href="/drafts">Go to Emails</LinkButton>}
      />
    );

  const contacted = rows.filter((r) => r.o.status !== "drafted").length;
  const replied = rows.filter((r) => ["replied", "call", "closed"].includes(r.o.status) && r.o.events.some((e) => e.type === "replied" || e.type === "call")).length;
  const calls = rows.filter((r) => r.o.events.some((e) => e.type === "call")).length;
  const dueNow = rows.filter((r) => r.o.status === "sent" && r.o.followUpAt && r.o.followUpAt < Date.now()).length;
  const open = openId ? rows.find((r) => r.m.founder.id === openId) : undefined;

  function exportCsv() {
    const head = "founder,company,role,status,last_event,last_event_at,follow_up,notes";
    const lines = rows.map(({ o, m }) => {
      const last = o.events[o.events.length - 1];
      return [m.founder.name, m.company.name, m.founder.role, o.status, last?.type ?? "", last ? new Date(last.at).toISOString() : "", o.followUpAt ? new Date(o.followUpAt).toISOString() : "", o.notes]
        .map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`)
        .join(",");
    });
    const blob = new Blob([[head, ...lines].join("\n")], { type: "text/csv" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "sutra-outreach.csv";
    a.click();
  }

  return (
    <div>
      <PageHeader
        eyebrow="Step 4 of 4"
        title={<>Who you&apos;ve <span className="italic">reached</span>, and what happened</>}
        sub="Drag cards between columns. Sent emails get a follow-up reminder after 4 days; one polite nudge, then let it go."
        right={<Button variant="secondary" onClick={exportCsv}><Download size={15} /> Export CSV</Button>}
      />
      <div className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-5">
        <Stat label="In pipeline" value={rows.length} />
        <Stat label="Contacted" value={contacted} accent="var(--color-indigo)" />
        <Stat label="Reply rate" value={contacted ? `${Math.round((replied / contacted) * 100)}%` : "—"} hint={`${replied} replied`} accent="var(--color-teal)" />
        <Stat label="Calls booked" value={calls} accent="var(--color-leaf)" />
        <Stat label="Follow-ups due" value={dueNow} accent={dueNow ? "var(--color-vermilion)" : undefined} />
      </div>

      <div className="grid gap-3 overflow-x-auto pb-2 md:grid-cols-5">
        {COLS.map((col) => {
          const items = rows.filter((r) => r.o.status === col.id).sort((a, b) => (b.o.events.at(-1)?.at ?? 0) - (a.o.events.at(-1)?.at ?? 0));
          return (
            <div
              key={col.id}
              onDragOver={(e) => (e.preventDefault(), setOver(col.id))}
              onDragLeave={() => setOver(null)}
              onDrop={(e) => {
                const id = e.dataTransfer.getData("text/plain");
                setOver(null);
                if (id && outreach[id]?.status !== col.id) {
                  moveTo(id, col.id);
                  toast(`Moved to ${col.label}`);
                }
              }}
              className={clsx("min-h-[300px] min-w-[200px] rounded-[18px] border border-dashed p-2.5 transition-colors", over === col.id ? "border-teal bg-teal-soft/40" : "border-line-2 bg-paper-2/40")}
            >
              <div className="mb-2.5 flex items-center gap-2 px-1">
                <span className={clsx("h-2 w-2 rounded-full", col.dot)} />
                <span className="text-[13px] font-semibold">{col.label}</span>
                <span className="font-mono text-[11px] text-ink-3">{items.length}</span>
              </div>
              <div className="space-y-2">
                {items.map(({ o, m }) => <Card key={m.founder.id} m={m} o={o} onOpen={() => setOpenId(m.founder.id)} />)}
                {!items.length && <div className="px-2 py-6 text-center text-[11.5px] text-ink-3">{col.hint}</div>}
              </div>
            </div>
          );
        })}
      </div>

      <Drawer open={!!open} onClose={() => setOpenId(null)} width={480}>
        {open && (
          <div className="space-y-4 p-6 pt-7">
            <div className="flex items-center gap-3 pr-10">
              <Avatar name={open.m.founder.name} size={48} />
              <div>
                <h2 className="font-display text-[24px] leading-tight">{open.m.founder.name}</h2>
                <div className="text-[13px] text-ink-3">{open.m.founder.role} · {open.m.company.name}</div>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {COLS.map((c) => (
                <button
                  key={c.id}
                  onClick={() => moveTo(open.m.founder.id, c.id)}
                  className={clsx("inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[12.5px] font-medium", open.o.status === c.id ? "border-ink bg-ink text-paper" : "border-line-2 text-ink-2 hover:border-ink-3")}
                >
                  <span className={clsx("h-1.5 w-1.5 rounded-full", c.dot)} /> {c.label}
                </button>
              ))}
            </div>
            {open.o.status === "closed" && (
              <div className="flex flex-wrap gap-2">
                {["Offer", "Not now", "No reply", "Not a fit"].map((x) => (
                  <button key={x} onClick={() => updateOutreach(open.m.founder.id, { outcome: x })} className={clsx("rounded-full px-3 py-1 text-[12px]", open.o.outcome === x ? "bg-teal text-white" : "bg-paper-2 text-ink-2")}>
                    {x}
                  </button>
                ))}
              </div>
            )}
            <div className="card p-4">
              <label className="label">Follow-up reminder</label>
              <div className="mt-2 flex items-center gap-2">
                <input
                  type="date"
                  className="field !py-1.5"
                  value={open.o.followUpAt ? new Date(open.o.followUpAt).toISOString().slice(0, 10) : ""}
                  onChange={(e) => updateOutreach(open.m.founder.id, { followUpAt: e.target.value ? new Date(e.target.value + "T10:00").getTime() : undefined })}
                />
                {open.o.status === "sent" && profile && (
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      const f = followUpDraft(profile, open.m);
                      navigator.clipboard.writeText(`Subject: ${f.subject}\n\n${f.body}`);
                      logEvent(open.m.founder.id, { type: "followup", note: "Follow-up drafted" }, { followUpAt: undefined });
                      toast("Follow-up copied to clipboard");
                    }}
                  >
                    <Mail size={13} /> Copy follow-up
                  </Button>
                )}
              </div>
            </div>
            <div className="card p-4">
              <label className="label">Notes</label>
              <textarea
                className="field mt-2"
                rows={3}
                value={open.o.notes}
                onChange={(e) => updateOutreach(open.m.founder.id, { notes: e.target.value })}
                placeholder="What they said, next steps…"
              />
              <div className="mt-2 flex gap-2">
                <input className="field !py-1.5" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Log a quick update" />
                <Button size="sm" variant="secondary" disabled={!note.trim()} onClick={() => (logEvent(open.m.founder.id, { type: "note", note }), setNote(""))}>
                  Log
                </Button>
              </div>
            </div>
            <div className="card p-4">
              <div className="label mb-3">Timeline</div>
              <ol className="relative space-y-3 border-l border-line-2 pl-4">
                {[...open.o.events].reverse().map((e, i) => (
                  <li key={i} className="relative">
                    <span className="absolute -left-[25px] top-0.5 flex h-[18px] w-[18px] items-center justify-center rounded-full border border-line-2 bg-card text-ink-2">{EVENT_ICON[e.type]}</span>
                    <div className="text-[13px] font-medium capitalize">{e.type === "call" ? "Call booked" : e.type}</div>
                    {e.note && <div className="text-[12.5px] text-ink-2">{e.note}</div>}
                    <div className="text-[11px] text-ink-3">{fmt(e.at)}</div>
                  </li>
                ))}
              </ol>
            </div>
            {drafts[open.m.founder.id] && (
              <details className="card p-4 text-[13px]">
                <summary className="cursor-pointer font-medium">{open.o.status === "drafted" ? "The draft" : "Email that was sent"}</summary>
                <div className="mt-2 font-medium">{drafts[open.m.founder.id].subject}</div>
                <pre className="mt-1 whitespace-pre-wrap font-sans text-ink-2">{drafts[open.m.founder.id].body}</pre>
                {open.o.previewUrl && <a className="mt-2 inline-block text-indigo underline" href={open.o.previewUrl} target="_blank" rel="noreferrer">Open the test message</a>}
              </details>
            )}
          </div>
        )}
      </Drawer>
    </div>
  );
}
