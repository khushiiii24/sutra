import { ArrowRight, Cpu, Database, Fingerprint, MailCheck, ScanText, ShieldCheck, Users } from "lucide-react";
import { DemoButton } from "@/components/DemoButton";
import { LinkButton } from "@/components/ui";
import { companies, founders, ycPool } from "@/lib/data";

const PEOPLE = [
  { name: "Vasanth K.", co: "smallcase", chip: "IIT Kharagpur", kind: "bg-indigo-soft text-indigo", y: 38, score: 86 },
  { name: "Lalit K.", co: "Groww", chip: "Both ex-Flipkart", kind: "bg-teal-soft text-teal-ink", y: 128, score: 79 },
  { name: "Aseem G.", co: "SuperKalam", chip: "Both ex-Razorpay", kind: "bg-teal-soft text-teal-ink", y: 218, score: 71 },
  { name: "Arghya B.", co: "Adalat AI", chip: "NLP · GenAI", kind: "bg-marigold-soft text-marigold-ink", y: 308, score: 58 },
];

function ThreadHero() {
  return (
    <div className="relative mx-auto hidden h-[400px] w-full max-w-[540px] sm:block" aria-hidden>
      <svg className="absolute inset-0 h-full w-full" viewBox="0 0 540 400" fill="none">
        {PEOPLE.map((p, i) => (
          <path
            key={p.name}
            d={`M 168 200 C 250 200, 250 ${p.y + 30}, 318 ${p.y + 30}`}
            stroke={i === 0 ? "var(--color-teal)" : i === 3 ? "var(--color-marigold)" : "var(--color-teal)"}
            strokeOpacity={1 - i * 0.18}
            strokeWidth={3.2 - i * 0.6}
            strokeLinecap="round"
            strokeDasharray="600"
            className="animate-draw"
            style={{ animationDelay: `${0.2 + i * 0.18}s` }}
          />
        ))}
        {PEOPLE.map((p, i) => (
          <circle key={i} cx="244" cy={(200 + p.y + 30) / 2} r="3.5" fill="var(--color-marigold)" className="animate-rise" style={{ animationDelay: `${1 + i * 0.15}s` }} />
        ))}
      </svg>
      <div className="card absolute left-0 top-[138px] w-[168px] animate-rise p-4" style={{ boxShadow: "var(--shadow-lift)" }}>
        <div className="flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-ink font-display text-[12px] text-white">You</span>
          <div className="leading-tight">
            <div className="text-[13px] font-semibold">Aarav M.</div>
            <div className="text-[11px] text-ink-3">B.Tech · 2027</div>
          </div>
        </div>
        <div className="mt-3 flex flex-wrap gap-1">
          {["IIT KGP", "Flipkart", "Razorpay", "LLMs"].map((c) => (
            <span key={c} className="rounded-full bg-paper-2 px-2 py-0.5 text-[10.5px] font-medium text-ink-2">
              {c}
            </span>
          ))}
        </div>
      </div>
      {PEOPLE.map((p, i) => (
        <div
          key={p.name}
          className="card absolute right-0 flex w-[222px] animate-rise items-center gap-3 px-3 py-2.5"
          style={{ top: p.y, animationDelay: `${0.5 + i * 0.15}s` }}
        >
          <div className="min-w-0 flex-1">
            <div className="flex items-baseline justify-between">
              <span className="text-[13px] font-semibold">{p.name}</span>
              <span className="font-mono text-[11px] font-semibold text-teal">{p.score}</span>
            </div>
            <div className="text-[11px] text-ink-3">{p.co}</div>
            <span className={`mt-1 inline-block rounded-full px-2 py-0.5 text-[10.5px] font-medium ${p.kind}`}>{p.chip}</span>
          </div>
        </div>
      ))}
    </div>
  );
}

const STEPS = [
  { icon: ScanText, title: "Add your background", body: "Drop in your CV. A local model reads out your schools, internships, skills and projects — you fix anything it got wrong." },
  { icon: Users, title: "Find the right people", body: `Sutra ranks ${founders.length} founders across ${companies.length} Indian startups by what you actually share, and shows every reason.` },
  { icon: MailCheck, title: "Review short, true emails", body: "Each draft uses only facts from your profile and theirs. A live truth check flags anything it can't back up." },
  { icon: Fingerprint, title: "Track what happens", body: "Sent, replied, call booked — with follow-up nudges so nobody falls through the cracks." },
];

export default function Home() {
  const withEdu = founders.filter((f) => f.education.length).length;
  return (
    <div>
      <section className="grid items-center gap-10 pb-16 pt-6 lg:grid-cols-[1.05fr_1fr]">
        <div className="animate-rise">
          <div className="label mb-4 flex items-center gap-2">
            <span className="h-px w-6 bg-marigold" /> Cold outreach for Indian startups
          </div>
          <h1 className="font-display text-[52px] font-medium leading-[1.02] tracking-[-0.02em] md:text-[66px]">
            Cold emails with a <span className="thread-underline italic">common thread</span>.
          </h1>
          <p className="mt-6 max-w-xl text-[17px] leading-relaxed text-ink-2">
            Sutra reads your CV, finds the founders you genuinely have something in common with, and drafts a short email to each that says only
            true things. It runs on open-source models on your own machine. No API keys, no data leaving your browser.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <LinkButton href="/onboard" size="lg">
              Start with my CV <ArrowRight size={17} />
            </LinkButton>
            <DemoButton />
          </div>
          <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-[13px] text-ink-2">
            <span className="inline-flex items-center gap-1.5">
              <Cpu size={14} className="text-teal" /> Qwen 2.5 via Ollama
            </span>
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck size={14} className="text-teal" /> Test-send mode on by default
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Database size={14} className="text-teal" /> Own database, every fact sourced
            </span>
          </div>
        </div>
        <ThreadHero />
      </section>

      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          [companies.length, "Indian startups", "hand-picked, why each made the cut"],
          [founders.length, "founders", `${withEdu} with sourced education`],
          [ycPool.length, "YC India companies", "auto-imported pool to curate next"],
          ["₹0", "to run", "local model · free tools · no keys"],
        ].map(([v, l, h]) => (
          <div key={String(l)} className="card px-5 py-4">
            <div className="font-display text-[34px] leading-none text-teal">{v}</div>
            <div className="mt-1 text-[14px] font-medium">{l}</div>
            <div className="text-[12.5px] text-ink-3">{h}</div>
          </div>
        ))}
      </section>

      <section className="mt-16">
        <div className="label mb-3">How it works</div>
        <div className="grid gap-4 md:grid-cols-4">
          {STEPS.map((s, i) => (
            <div key={s.title} className="card relative p-5">
              <div className="mb-4 flex items-center justify-between">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-soft text-teal">
                  <s.icon size={19} />
                </span>
                <span className="font-mono text-[12px] text-ink-3">0{i + 1}</span>
              </div>
              <h3 className="font-display text-[20px] leading-tight">{s.title}</h3>
              <p className="mt-2 text-[14px] leading-relaxed text-ink-2">{s.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-16 grid gap-4 md:grid-cols-3">
        {[
          ["Only true things", "Every name, school, company and number in a draft is checked against the two profiles. If the model invents something, Sutra rejects the draft and falls back to a grounded template."],
          ["Your machine, your data", "Your CV, drafts and pipeline live in your browser's local storage. The model runs locally through Ollama — nothing is sent to an AI provider."],
          ["Built not to spam", "Safe mode redirects every send to your own inbox, there's a daily cap, and the tracker nudges you to follow up once — not five times."],
        ].map(([t, b]) => (
          <div key={t} className="rounded-[18px] border border-dashed border-line-2 p-5">
            <h3 className="font-display text-[19px] italic">{t}</h3>
            <p className="mt-2 text-[14px] leading-relaxed text-ink-2">{b}</p>
          </div>
        ))}
      </section>
    </div>
  );
}
