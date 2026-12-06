"use client";
import clsx from "clsx";
import { X } from "lucide-react";
import Link from "next/link";
import { forwardRef, useEffect, useRef, useState } from "react";
import type { ReasonKind } from "@/lib/types";

/* ------------------------------- Button ------------------------------- */
type BtnVariant = "primary" | "secondary" | "ghost" | "marigold" | "danger";
const btnBase =
  "inline-flex items-center justify-center gap-2 rounded-full font-medium transition-all duration-150 disabled:opacity-45 disabled:pointer-events-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal/40 active:scale-[0.98] whitespace-nowrap";
const btnVariants: Record<BtnVariant, string> = {
  primary: "bg-teal text-white hover:bg-teal-ink shadow-[0_1px_0_rgba(255,255,255,.15)_inset,0_6px_16px_-8px_rgba(15,90,85,.7)]",
  secondary: "bg-card text-ink border border-line-2 hover:border-ink-3 hover:bg-white",
  ghost: "text-ink-2 hover:text-ink hover:bg-paper-2",
  marigold: "bg-marigold text-ink hover:brightness-95 shadow-[0_6px_16px_-8px_rgba(228,160,51,.9)]",
  danger: "text-vermilion hover:bg-vermilion-soft",
};
const btnSizes = { sm: "h-8 px-3 text-[13px]", md: "h-10 px-4 text-sm", lg: "h-12 px-6 text-[15px]" };

export const Button = forwardRef<
  HTMLButtonElement,
  React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: BtnVariant; size?: keyof typeof btnSizes }
>(function Button({ variant = "primary", size = "md", className, ...props }, ref) {
  return <button ref={ref} className={clsx(btnBase, btnVariants[variant], btnSizes[size], className)} {...props} />;
});

export function LinkButton({
  href,
  variant = "primary",
  size = "md",
  className,
  children,
}: {
  href: string;
  variant?: BtnVariant;
  size?: keyof typeof btnSizes;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <Link href={href} className={clsx(btnBase, btnVariants[variant], btnSizes[size], className)}>
      {children}
    </Link>
  );
}

/* -------------------------------- Chips ------------------------------- */
export const kindStyle: Record<ReasonKind | "neutral", string> = {
  school: "bg-indigo-soft text-indigo border-indigo/15",
  "school-network": "bg-indigo-soft/70 text-indigo border-indigo/10",
  company: "bg-teal-soft text-teal-ink border-teal/15",
  sector: "bg-marigold-soft text-marigold-ink border-marigold/20",
  skill: "bg-marigold-soft/60 text-marigold-ink border-marigold/15",
  role: "bg-paper-2 text-ink-2 border-line-2",
  hiring: "bg-leaf-soft text-leaf border-leaf/15",
  stage: "bg-paper-2 text-ink-2 border-line-2",
  city: "bg-vermilion-soft text-vermilion border-vermilion/15",
  hometown: "bg-vermilion-soft text-vermilion border-vermilion/15",
  interest: "bg-vermilion-soft/70 text-vermilion border-vermilion/10",
  neutral: "bg-paper-2 text-ink-2 border-line",
};

export function Chip({
  kind = "neutral",
  children,
  onRemove,
  className,
  title,
}: {
  kind?: ReasonKind | "neutral";
  children: React.ReactNode;
  onRemove?: () => void;
  className?: string;
  title?: string;
}) {
  return (
    <span
      title={title}
      className={clsx(
        "inline-flex items-center gap-1 rounded-full border px-2.5 py-[3px] text-[12px] font-medium leading-5",
        kindStyle[kind],
        className
      )}
    >
      {children}
      {onRemove && (
        <button onClick={onRemove} className="-mr-1 rounded-full p-0.5 opacity-60 hover:opacity-100" aria-label="Remove">
          <X size={12} />
        </button>
      )}
    </span>
  );
}

export function ToggleChip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={on}
      className={clsx(
        "rounded-full border px-3 py-1.5 text-[13px] font-medium transition-colors",
        on ? "border-teal bg-teal text-white" : "border-line-2 bg-card text-ink-2 hover:border-ink-3 hover:text-ink"
      )}
    >
      {children}
    </button>
  );
}

/* ------------------------------- Avatar ------------------------------- */
const AV_COLORS = ["#0f5a55", "#3a4a96", "#cf5530", "#8a5a0b", "#4f7f34", "#6b3d73", "#255d82"];
export function Avatar({ name, size = 36, className }: { name: string; size?: number; className?: string }) {
  const initials = name
    .split(/\s+/)
    .map((w) => w[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const bg = AV_COLORS[h % AV_COLORS.length];
  return (
    <span
      className={clsx("inline-flex shrink-0 select-none items-center justify-center rounded-full font-display font-semibold text-white", className)}
      style={{ width: size, height: size, fontSize: size * 0.38, background: bg, boxShadow: "inset 0 0 0 2px rgba(255,255,255,.18)" }}
    >
      {initials}
    </span>
  );
}

/* ------------------------------ Score bar ----------------------------- */
export function ScoreThread({ score, compact }: { score: number; compact?: boolean }) {
  const color = score >= 70 ? "var(--color-teal)" : score >= 45 ? "var(--color-marigold)" : "var(--color-ink-3)";
  return (
    <div className={clsx("flex items-center gap-2", compact ? "w-24" : "w-32")}>
      <div className="relative h-[6px] flex-1 overflow-hidden rounded-full bg-paper-2">
        <div className="knots absolute inset-y-0 left-0 rounded-full" style={{ width: `${score}%`, background: color }} />
      </div>
      <span className="w-7 text-right font-mono text-[12px] font-semibold tabular-nums" style={{ color }}>
        {score}
      </span>
    </div>
  );
}

/* -------------------------------- Drawer ------------------------------ */
export function Drawer({ open, onClose, children, width = 560 }: { open: boolean; onClose: () => void; children: React.ReactNode; width?: number }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);
  return (
    <div className={clsx("fixed inset-0 z-50", open ? "pointer-events-auto" : "pointer-events-none")} aria-hidden={!open}>
      <div onClick={onClose} className={clsx("absolute inset-0 bg-ink/25 backdrop-blur-[2px] transition-opacity duration-200", open ? "opacity-100" : "opacity-0")} />
      <aside
        role="dialog"
        className={clsx(
          "absolute right-0 top-0 h-full max-w-[100vw] overflow-y-auto border-l border-line bg-paper shadow-2xl transition-transform duration-300 ease-out scroll-thin",
          open ? "translate-x-0" : "translate-x-full"
        )}
        style={{ width }}
      >
        <button onClick={onClose} className="absolute right-4 top-4 z-10 rounded-full p-2 text-ink-3 hover:bg-paper-2 hover:text-ink" aria-label="Close">
          <X size={18} />
        </button>
        {children}
      </aside>
    </div>
  );
}

/* --------------------------------- Toast ------------------------------ */
type ToastT = { id: number; text: React.ReactNode; tone?: "ok" | "warn" | "err" };
let pushToast: (t: Omit<ToastT, "id">) => void = () => {};
export const toast = (text: React.ReactNode, tone: ToastT["tone"] = "ok") => pushToast({ text, tone });

export function Toaster() {
  const [items, setItems] = useState<ToastT[]>([]);
  const n = useRef(0);
  useEffect(() => {
    pushToast = (t) => {
      const id = ++n.current;
      setItems((x) => [...x, { ...t, id }]);
      setTimeout(() => setItems((x) => x.filter((i) => i.id !== id)), 6500);
    };
  }, []);
  return (
    <div className="pointer-events-none fixed bottom-5 left-1/2 z-[60] flex -translate-x-1/2 flex-col items-center gap-2">
      {items.map((t) => (
        <div
          key={t.id}
          className={clsx(
            "pointer-events-auto animate-rise rounded-2xl border px-4 py-2.5 text-sm shadow-lg",
            t.tone === "err" ? "border-vermilion/30 bg-vermilion-soft text-vermilion" : t.tone === "warn" ? "border-marigold/40 bg-marigold-soft text-marigold-ink" : "border-teal/20 bg-ink text-white"
          )}
        >
          {t.text}
        </div>
      ))}
    </div>
  );
}

/* ---------------------------- Section header -------------------------- */
export function PageHeader({ eyebrow, title, sub, right }: { eyebrow?: string; title: React.ReactNode; sub?: React.ReactNode; right?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="max-w-2xl">
        {eyebrow && <div className="label mb-2">{eyebrow}</div>}
        <h1 className="font-display text-[34px] font-medium leading-[1.1] tracking-[-0.01em] text-ink md:text-[40px]">{title}</h1>
        {sub && <p className="mt-2 text-[15px] leading-relaxed text-ink-2">{sub}</p>}
      </div>
      {right}
    </div>
  );
}

export function Empty({ icon, title, body, action }: { icon: React.ReactNode; title: string; body: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="card flex flex-col items-center px-8 py-16 text-center">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-paper-2 text-teal">{icon}</div>
      <h3 className="font-display text-2xl">{title}</h3>
      <p className="mt-2 max-w-md text-[15px] text-ink-2">{body}</p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

export function Stat({ label, value, hint, accent }: { label: string; value: React.ReactNode; hint?: string; accent?: string }) {
  return (
    <div className="card px-4 py-3">
      <div className="label">{label}</div>
      <div className="mt-1 font-display text-[28px] leading-none tabular-nums" style={{ color: accent }}>
        {value}
      </div>
      {hint && <div className="mt-1 text-[12px] text-ink-3">{hint}</div>}
    </div>
  );
}
