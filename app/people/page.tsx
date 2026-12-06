"use client";
import clsx from "clsx";
import { ArrowRight, Check, EyeOff, Search, SlidersHorizontal, Users } from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { FounderDrawer } from "@/components/FounderDrawer";
import { Avatar, Button, Chip, Empty, LinkButton, PageHeader, ScoreThread, ToggleChip } from "@/components/ui";
import { DemoButton } from "@/components/DemoButton";
import { cities, sectors } from "@/lib/data";
import { useHydrated, useStore } from "@/lib/store";
import { useMatches } from "@/lib/useMatches";
import type { Match } from "@/lib/types";

export default function People() {
  const hydrated = useHydrated();
  const router = useRouter();
  const { profile, shortlist, toggleShortlist, setShortlist, skipped, skip, unskip } = useStore();
  const { matches } = useMatches();
  const [q, setQ] = useState("");
  const [sector, setSector] = useState("");
  const [city, setCity] = useState("");
  const [hiringOnly, setHiringOnly] = useState(false);
  const [sharedOnly, setSharedOnly] = useState(false);
  const [showSkipped, setShowSkipped] = useState(false);
  const [open, setOpen] = useState<Match | null>(null);

  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return matches.filter((m) => {
      if (!showSkipped && skipped.includes(m.founder.id)) return false;
      if (sector && m.company.sector !== sector) return false;
      if (city && m.company.city !== city) return false;
      if (hiringOnly && !m.company.hiring) return false;
      if (sharedOnly && !m.reasons.some((r) => r.shared)) return false;
      if (s) {
        const hay = `${m.founder.name} ${m.company.name} ${m.company.sector} ${m.founder.education.join(" ")} ${m.founder.past.join(" ")} ${m.company.tags.join(" ")}`.toLowerCase();
        if (!hay.includes(s)) return false;
      }
      return true;
    });
  }, [matches, q, sector, city, hiringOnly, sharedOnly, skipped, showSkipped]);

  if (!hydrated) return null;
  if (!profile)
    return (
      <Empty
        icon={<Users size={24} />}
        title="First, tell Sutra about you"
        body="Ranking needs your background — upload a CV or use the sample profile to see how it works."
        action={
          <div className="flex gap-2">
            <LinkButton href="/onboard">Add my background</LinkButton>
            <DemoButton size="md" />
          </div>
        }
      />
    );

  const withShared = matches.filter((m) => m.reasons.some((r) => r.shared)).length;
  const topIds = list.slice(0, 10).map((m) => m.founder.id);

  return (
    <div>
      <PageHeader
        eyebrow="Step 2 of 4"
        title={
          <>
            {matches.length} founders, ranked for <span className="italic">{profile.name.split(" ")[0]}</span>
          </>
        }
        sub={
          <>
            <span className="font-medium text-ink">{withShared}</span> share something real with you: a school, company, city or interest. Click anyone to see why they rank where they do.
          </>
        }
        right={
          <Button variant="secondary" onClick={() => setShortlist([...shortlist, ...topIds])}>
            <Check size={15} /> Shortlist top 10
          </Button>
        }
      />

      <div className="card mb-4 flex flex-wrap items-center gap-2 p-2.5">
        <div className="relative min-w-[220px] flex-1">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-3" />
          <input className="field !rounded-full !py-2 !pl-9" placeholder="Search name, company, school, sector…" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <select className="field !w-auto !rounded-full !py-2" value={sector} onChange={(e) => setSector(e.target.value)}>
          <option value="">All sectors</option>
          {sectors.map((s) => <option key={s}>{s}</option>)}
        </select>
        <select className="field !w-auto !rounded-full !py-2" value={city} onChange={(e) => setCity(e.target.value)}>
          <option value="">All cities</option>
          {cities.map((s) => <option key={s}>{s}</option>)}
        </select>
        <ToggleChip on={hiringOnly} onClick={() => setHiringOnly(!hiringOnly)}>Hiring</ToggleChip>
        <ToggleChip on={sharedOnly} onClick={() => setSharedOnly(!sharedOnly)}>Shared background</ToggleChip>
        {skipped.length > 0 && (
          <ToggleChip on={showSkipped} onClick={() => setShowSkipped(!showSkipped)}>
            Skipped ({skipped.length})
          </ToggleChip>
        )}
      </div>

      <div className="card overflow-hidden">
        <div className="hidden grid-cols-[44px_36px_minmax(0,1.3fr)_minmax(0,1fr)_minmax(0,1.6fr)_140px_80px] items-center gap-3 border-b border-line bg-paper-2/50 px-4 py-2.5 md:grid">
          <span className="label">#</span>
          <span />
          <span className="label">Founder</span>
          <span className="label">Company</span>
          <span className="label">Common thread</span>
          <span className="label">Match</span>
          <span />
        </div>
        {list.length === 0 && (
          <div className="flex flex-col items-center gap-2 py-14 text-center text-ink-3">
            <SlidersHorizontal size={22} />
            Nobody matches those filters.
          </div>
        )}
        {list.map((m) => {
          const rank = matches.indexOf(m) + 1;
          const on = shortlist.includes(m.founder.id);
          const isSkipped = skipped.includes(m.founder.id);
          return (
            <div
              key={m.founder.id}
              onClick={() => setOpen(m)}
              className={clsx(
                "group grid cursor-pointer grid-cols-[36px_minmax(0,1fr)_auto] items-center gap-3 border-b border-line/70 px-4 py-3 transition-colors last:border-b-0 hover:bg-paper md:grid-cols-[44px_36px_minmax(0,1.3fr)_minmax(0,1fr)_minmax(0,1.6fr)_140px_80px]",
                on && "bg-teal-soft/30",
                isSkipped && "opacity-50"
              )}
            >
              <span className="hidden font-mono text-[13px] text-ink-3 md:block">{String(rank).padStart(2, "0")}</span>
              <Avatar name={m.founder.name} size={36} />
              <div className="min-w-0">
                <div className="truncate text-[14.5px] font-semibold">{m.founder.name}</div>
                <div className="truncate text-[12.5px] text-ink-3">{m.founder.role}</div>
                <div className="mt-1 flex flex-wrap gap-1 md:hidden">
                  {m.reasons.slice(0, 2).map((r, i) => <Chip key={i} kind={r.kind}>{r.label}</Chip>)}
                </div>
              </div>
              <div className="hidden min-w-0 md:block">
                <div className="truncate text-[14px] font-medium">{m.company.name}</div>
                <div className="truncate text-[12px] text-ink-3">{m.company.sector} · {m.company.city}</div>
              </div>
              <div className="hidden flex-wrap gap-1 md:flex">
                {m.reasons.slice(0, 3).map((r, i) => <Chip key={i} kind={r.kind} title={r.detail}>{r.label}</Chip>)}
                {m.reasons.length === 0 && <span className="text-[12px] text-ink-3">—</span>}
              </div>
              <div className="hidden md:block"><ScoreThread score={m.score} compact /></div>
              <div className="flex items-center justify-end gap-1" onClick={(e) => e.stopPropagation()}>
                <button
                  onClick={() => (isSkipped ? unskip(m.founder.id) : skip(m.founder.id))}
                  className="rounded-full p-2 text-ink-3 opacity-0 transition-opacity hover:bg-paper-2 hover:text-ink group-hover:opacity-100"
                  title={isSkipped ? "Unskip" : "Skip"}
                >
                  <EyeOff size={15} />
                </button>
                <button
                  onClick={() => toggleShortlist(m.founder.id)}
                  aria-pressed={on}
                  title={on ? "Remove from shortlist" : "Add to shortlist"}
                  className={clsx(
                    "flex h-8 w-8 items-center justify-center rounded-full border transition-all",
                    on ? "border-teal bg-teal text-white" : "border-line-2 text-ink-3 hover:border-teal hover:text-teal"
                  )}
                >
                  <Check size={15} />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {shortlist.length > 0 && (
        <div className="fixed bottom-6 left-1/2 z-30 flex -translate-x-1/2 animate-rise items-center gap-4 rounded-full border border-ink/10 bg-ink py-2 pl-5 pr-2 text-paper shadow-2xl">
          <span className="text-[14px]">
            <span className="font-mono font-semibold text-marigold">{shortlist.length}</span> shortlisted
          </span>
          <button className="text-[13px] text-paper/60 hover:text-paper" onClick={() => setShortlist([])}>Clear</button>
          <Button variant="marigold" onClick={() => router.push("/drafts")}>
            Write emails <ArrowRight size={15} />
          </Button>
        </div>
      )}

      <FounderDrawer m={open} onClose={() => setOpen(null)} />
    </div>
  );
}
