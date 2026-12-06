"use client";
import clsx from "clsx";
import { Cpu, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useHydrated, useStore } from "@/lib/store";

export function Logo({ className }: { className?: string }) {
  return (
    <Link href="/" className={clsx("group inline-flex items-center gap-2", className)} aria-label="Sutra home">
      <svg width="30" height="30" viewBox="0 0 32 32" aria-hidden>
        <circle cx="7" cy="16" r="4" fill="var(--color-teal)" />
        <circle cx="25" cy="8" r="3" fill="var(--color-marigold)" />
        <circle cx="25" cy="24" r="3" fill="var(--color-vermilion)" />
        <path d="M10.5 14.5 C 16 9, 18 8, 22 8" stroke="var(--color-teal)" strokeWidth="1.8" fill="none" strokeLinecap="round" />
        <path d="M10.5 17.5 C 16 23, 18 24, 22 24" stroke="var(--color-teal)" strokeWidth="1.8" fill="none" strokeLinecap="round" />
      </svg>
      <span className="font-display text-[24px] font-medium italic leading-none tracking-tight text-ink">sutra</span>
    </Link>
  );
}

export interface AppStatus {
  llm: { available: boolean; model: string; models: string[]; url: string };
  send: { transport: string; safeMode: boolean; smtpHost: string | null; dailyCap: number };
}

let cached: Promise<AppStatus> | null = null;
export function useAppStatus() {
  const [s, setS] = useState<AppStatus | null>(null);
  useEffect(() => {
    cached ??= fetch("/api/status").then((r) => r.json());
    cached.then(setS).catch(() => setS(null));
  }, []);
  return s;
}
export function refreshAppStatus() {
  cached = null;
}

const STEPS = [
  { href: "/onboard", label: "Background", n: 1 },
  { href: "/people", label: "People", n: 2 },
  { href: "/drafts", label: "Emails", n: 3 },
  { href: "/tracker", label: "Tracker", n: 4 },
];

export function Header() {
  const path = usePathname();
  const h = useHydrated();
  const { profile, shortlist, drafts, outreach } = useStore();
  const status = useAppStatus();
  const sent = Object.values(outreach).filter((o) => o.status !== "drafted").length;
  const counts: Record<string, string | null> = h
    ? {
        "/onboard": profile ? "✓" : null,
        "/people": profile ? null : null,
        "/drafts": shortlist.length ? `${Object.keys(drafts).filter((k) => shortlist.includes(k)).length}/${shortlist.length}` : null,
        "/tracker": sent ? String(sent) : null,
      }
    : {};

  return (
    <header className="sticky top-0 z-40 border-b border-line/80 bg-paper/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-[1240px] items-center gap-6 px-5">
        <Logo />
        <nav className="ml-2 hidden items-center gap-1 md:flex" aria-label="Steps">
          {STEPS.map((s, i) => {
            const active = path?.startsWith(s.href);
            return (
              <div key={s.href} className="flex items-center">
                {i > 0 && <span className="mx-1 h-px w-4 bg-line-2" aria-hidden />}
                <Link
                  href={s.href}
                  className={clsx(
                    "flex items-center gap-2 rounded-full px-3 py-1.5 text-[13.5px] font-medium transition-colors",
                    active ? "bg-ink text-paper" : "text-ink-2 hover:bg-paper-2 hover:text-ink"
                  )}
                >
                  <span
                    className={clsx(
                      "flex h-5 w-5 items-center justify-center rounded-full font-mono text-[10.5px]",
                      active ? "bg-marigold text-ink" : "bg-paper-2 text-ink-3"
                    )}
                  >
                    {s.n}
                  </span>
                  {s.label}
                  {counts[s.href] && (
                    <span className={clsx("font-mono text-[11px]", active ? "text-marigold" : "text-teal")}>{counts[s.href]}</span>
                  )}
                </Link>
              </div>
            );
          })}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <Link
            href="/method"
            className={clsx(
              "hidden rounded-full px-3 py-1.5 text-[13px] font-medium lg:block",
              path?.startsWith("/method") ? "bg-paper-2 text-ink" : "text-ink-2 hover:text-ink"
            )}
          >
            Data & method
          </Link>
          <span
            title={status?.llm.available ? `Ollama at ${status.llm.url}` : "No local model detected — drafts use the grounded template. Run Ollama to enable AI drafting."}
            className={clsx(
              "hidden items-center gap-1.5 rounded-full border px-2.5 py-1 text-[12px] font-medium sm:inline-flex",
              status?.llm.available ? "border-teal/25 bg-teal-soft text-teal-ink" : "border-line-2 bg-card text-ink-3"
            )}
          >
            <Cpu size={13} />
            {status ? (status.llm.available ? status.llm.model : "Template mode") : "…"}
            <span className={clsx("h-1.5 w-1.5 rounded-full", status?.llm.available ? "bg-teal" : "bg-ink-3")} />
          </span>
          <span
            title="Safe mode: every send is redirected to your own address."
            className="inline-flex items-center gap-1.5 rounded-full border border-marigold/40 bg-marigold-soft px-2.5 py-1 text-[12px] font-medium text-marigold-ink"
          >
            <ShieldCheck size={13} /> Test sends only
          </span>
        </div>
      </div>
      <nav className="flex gap-1 overflow-x-auto border-t border-line/60 px-3 py-2 md:hidden">
        {[...STEPS, { href: "/method", label: "Method", n: 5 }].map((s) => (
          <Link
            key={s.href}
            href={s.href}
            className={clsx("rounded-full px-3 py-1 text-[13px]", path?.startsWith(s.href) ? "bg-ink text-paper" : "text-ink-2")}
          >
            {s.label}
          </Link>
        ))}
      </nav>
    </header>
  );
}
