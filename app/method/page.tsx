"use client";
import clsx from "clsx";
import { ExternalLink, Search } from "lucide-react";
import { useMemo, useState } from "react";
import { Chip, PageHeader, Stat } from "@/components/ui";
import { companies, emailData, founders, generatedAt, ycPool } from "@/lib/data";
import { tagLabel } from "@/lib/taxonomy";

const PIPE = [
  { n: "01", t: "Domain", d: "Take the company's website domain from the database (yc-oss for YC companies, the official site otherwise)." },
  { n: "02", t: "Patterns", d: "Generate 6–9 likely addresses (first@, first.last@, flast@ …) ordered by how common each is at small Indian startups." },
  { n: "03", t: "MX lookup", d: "Free DNS query. No MX record → the domain can't receive mail. The MX host also tells us the provider (Google, Microsoft, Zoho)." },
  { n: "04", t: "SMTP RCPT", d: "Open a conversation with the mail server and ask whether each address exists. Stop at RCPT TO; nothing is ever sent." },
  { n: "05", t: "Catch-all test", d: "Ask about a random address too. If the server accepts it, it accepts everything, so mark results as 'catch-all' rather than 'verified'." },
  { n: "06", t: "Corroborate", d: "For catch-all or unknown domains: look for the address in public places (company site, press releases, GitHub commits, talks)." },
];

function money(n: number) {
  return n < 1 ? `$${n.toFixed(2)}` : `$${n.toFixed(n < 10 ? 2 : 0)}`;
}

function CostCalc() {
  const [n, setN] = useState(1000);
  const [unresolved, setUnresolved] = useState(40);
  const [verifier, setVerifier] = useState(8);
  const [vps, setVps] = useState(5);
  const diy = vps;
  const hybrid = vps + (n * (unresolved / 100) * verifier) / 1000;
  const hunter = (n / 2000) * 49;
  return (
    <div className="card p-5">
      <h3 className="font-display text-[22px]">Cost per batch of founders</h3>
      <p className="mt-1 text-[13px] text-ink-3">Adjust the assumptions; prices as checked in December 2026.</p>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        {[
          ["Founders", n, setN, 100, 10000, 100, ""],
          ["Left unresolved by DIY (catch-all / unknown)", unresolved, setUnresolved, 0, 100, 5, "%"],
          ["Paid verifier, per 1,000 checks", verifier, setVerifier, 2, 20, 1, "$"],
          ["Small VPS with port 25 open, per month", vps, setVps, 0, 20, 1, "$"],
        ].map(([label, val, set, min, max, step, unit]) => (
          <label key={label as string} className="block">
            <div className="flex justify-between text-[12.5px]">
              <span className="text-ink-2">{label as string}</span>
              <span className="font-mono font-semibold">{unit === "$" ? "$" : ""}{(val as number).toLocaleString()}{unit === "%" ? "%" : ""}</span>
            </div>
            <input type="range" className="mt-1 w-full accent-teal" min={min as number} max={max as number} step={step as number} value={val as number} onChange={(e) => (set as (v: number) => void)(Number(e.target.value))} />
          </label>
        ))}
      </div>
      <div className="mt-5 grid gap-3 sm:grid-cols-3">
        {[
          ["Do it yourself", diy, "patterns + MX + SMTP on a $5 VPS", "teal"],
          ["Hybrid (recommended)", hybrid, "DIY first, paid check only for unclear ones", "marigold"],
          ["Fully paid finder", hunter, "Hunter Starter, $49 for 2,000 credits", "ink-3"],
        ].map(([t, v, h, c]) => (
          <div key={t as string} className={clsx("rounded-2xl border p-4", c === "marigold" ? "border-marigold/50 bg-marigold-soft/40" : "border-line bg-paper")}>
            <div className="text-[12.5px] font-semibold">{t as string}</div>
            <div className="mt-1 font-display text-[30px] leading-none">{money(v as number)}</div>
            <div className="mt-1 font-mono text-[11px] text-ink-3">{money(((v as number) / n) * 1000)} per 1,000</div>
            <div className="mt-2 text-[12px] text-ink-2">{h as string}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function Method() {
  const [q, setQ] = useState("");
  const rows = useMemo(() => {
    const s = q.toLowerCase();
    return companies.filter((c) => !s || `${c.name} ${c.sector} ${c.city} ${c.tags.join(" ")}`.toLowerCase().includes(s));
  }, [q]);
  const fByCo = useMemo(() => {
    const m = new Map<string, typeof founders>();
    for (const f of founders) m.set(f.companyId, [...(m.get(f.companyId) ?? []), f]);
    return m;
  }, []);
  const summary = emailData.summary ?? {};
  const withEdu = founders.filter((f) => f.education.length).length;
  const withPast = founders.filter((f) => f.past.length).length;

  return (
    <div className="space-y-10">
      <PageHeader
        eyebrow="Data & method"
        title={<>Where the data comes from, and <span className="italic">how emails are found</span></>}
        sub="Everything the tool recommends comes from this database. It is small on purpose: each company was chosen by hand, and each founder fact links to a public source."
      />

      <section>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
          <Stat label="Startups" value={companies.length} hint="hand-picked" />
          <Stat label="Founders" value={founders.length} hint="names checked on source" />
          <Stat label="With education" value={withEdu} hint="from public bios / press" accent="var(--color-indigo)" />
          <Stat label="With past companies" value={withPast} accent="var(--color-teal)" />
          <Stat label="Expansion pool" value={ycPool.length} hint="YC India, auto-imported" accent="var(--color-marigold-ink)" />
        </div>
      </section>

      <section>
        <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-[26px]">The database</h2>
            <p className="text-[13.5px] text-ink-2">
              Built by <code className="font-mono text-[12px]">scripts/build-db.mjs</code> from <code className="font-mono text-[12px]">data/curated.json</code> + the open yc-oss dataset · generated {new Date(generatedAt).toLocaleDateString("en-IN", { dateStyle: "medium" })}
            </p>
          </div>
          <div className="relative w-64">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-3" />
            <input className="field !rounded-full !py-2 !pl-8" placeholder="Filter companies" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
        </div>
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[900px] text-left text-[13px]">
            <thead className="border-b border-line bg-paper-2/50">
              <tr>
                {["Company", "Sector", "City", "Stage", "Team", "Hiring", "Founders", "Why it's here", "Source"].map((h) => (
                  <th key={h} className="label px-3 py-2.5 font-normal">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((c) => (
                <tr key={c.id} className="border-b border-line/60 align-top last:border-0">
                  <td className="px-3 py-2.5">
                    <div className="font-semibold">{c.name}</div>
                    <div className="text-[11.5px] text-ink-3">{c.ycBatch ? `YC ${c.ycBatch}` : "non-YC"}</div>
                  </td>
                  <td className="px-3 py-2.5">
                    <div>{c.sector}</div>
                    <div className="mt-1 flex flex-wrap gap-1">{c.tags.slice(0, 3).map((t) => <span key={t} className="rounded bg-paper-2 px-1.5 text-[10.5px] text-ink-3">{tagLabel(t)}</span>)}</div>
                  </td>
                  <td className="px-3 py-2.5">{c.city}</td>
                  <td className="px-3 py-2.5">{c.stage}</td>
                  <td className="px-3 py-2.5 font-mono">{c.teamSize ?? "—"}</td>
                  <td className="px-3 py-2.5">{c.hiring == null ? "—" : c.hiring ? <Chip kind="hiring">Yes</Chip> : "—"}</td>
                  <td className="px-3 py-2.5 text-[12.5px]">{(fByCo.get(c.id) ?? []).map((f) => f.name).join(", ")}</td>
                  <td className="max-w-[300px] px-3 py-2.5 text-[12.5px] text-ink-2">{c.why}</td>
                  <td className="px-3 py-2.5">
                    {c.sources.slice(0, 2).map((s) => (
                      <a key={s} href={s} target="_blank" rel="noreferrer" className="flex items-center gap-1 text-[11.5px] text-teal hover:underline">
                        {new URL(s).hostname.replace("www.", "")} <ExternalLink size={10} />
                      </a>
                    ))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <details className="card mt-3 p-4 text-[13px]">
          <summary className="cursor-pointer font-medium">Expansion pool: {ycPool.length} YC companies with an Indian location (auto-imported, founders not yet curated)</summary>
          <div className="mt-3 grid gap-x-6 gap-y-1 sm:grid-cols-2 lg:grid-cols-3">
            {ycPool
              .slice()
              .sort((a, b) => (b.teamSize ?? 0) - (a.teamSize ?? 0))
              .map((c) => (
                <div key={c.slug} className="flex items-baseline justify-between gap-2 border-b border-line/50 py-1">
                  <span className="truncate">
                    <span className={clsx("font-medium", c.curated && "text-teal")}>{c.name}</span>{" "}
                    <span className="text-[11.5px] text-ink-3">{c.oneLiner}</span>
                  </span>
                  <span className="shrink-0 font-mono text-[10.5px] text-ink-3">{c.batch?.replace(/(Winter|Summer|Spring|Fall) /, (x) => x[0])}</span>
                </div>
              ))}
          </div>
        </details>
      </section>

      <section>
        <h2 className="font-display text-[26px]">Finding and checking founder emails</h2>
        <p className="mt-1 max-w-3xl text-[13.5px] text-ink-2">
          No paid APIs. Implemented in <code className="font-mono text-[12px]">scripts/find-emails.mjs</code> (batch) and the <em>Check domain</em> button in each profile.
        </p>
        <div className="mt-4 grid gap-3 md:grid-cols-3 lg:grid-cols-6">
          {PIPE.map((s, i) => (
            <div key={s.n} className="card relative p-4">
              <div className="font-mono text-[11px] text-marigold-ink">{s.n}</div>
              <div className="mt-1 font-display text-[18px]">{s.t}</div>
              <p className="mt-1.5 text-[12.5px] leading-relaxed text-ink-2">{s.d}</p>
              {i < PIPE.length - 1 && <span className="absolute -right-2 top-1/2 hidden h-px w-4 bg-marigold lg:block" />}
            </div>
          ))}
        </div>
        <div className="mt-4 grid gap-4 lg:grid-cols-[1fr_1.2fr]">
          <div className="card p-5">
            <h3 className="font-display text-[20px]">Latest run</h3>
            <div className="mt-1 font-mono text-[12px] text-ink-3">
              mode: {emailData.mode} · {new Date(emailData.generatedAt).toLocaleString("en-IN")}
            </div>
            {emailData.note && <p className="mt-2 rounded-xl bg-marigold-soft/50 px-3 py-2 text-[12.5px] text-marigold-ink">{emailData.note}</p>}
            <div className="mt-3 flex flex-wrap gap-2">
              {Object.entries(summary).map(([k, v]) => (
                <span key={k} className="rounded-full bg-paper-2 px-3 py-1 text-[12.5px]">
                  <span className="font-mono font-semibold">{v}</span> {k.replace("_", "-")}
                </span>
              ))}
            </div>
            <ul className="mt-4 space-y-2 text-[13px] text-ink-2">
              <li><b className="text-ink">Port 25.</b> Most home ISPs and cloud hosts block outbound SMTP, so live probing needs a VPS that allows it. Without it, the tool still gives MX-checked pattern guesses with a confidence score.</li>
              <li><b className="text-ink">Catch-all.</b> Many startups use Google Workspace, which often accepts any address. Those are labelled "catch-all", never "verified".</li>
              <li><b className="text-ink">Be gentle.</b> One domain at a time with delays, no repeat probing. Aggressive probing gets an IP blacklisted.</li>
              <li><b className="text-ink">Final check.</b> The real test is a bounce. Send in small batches and stop using any address that bounces.</li>
            </ul>
          </div>
          <CostCalc />
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-2">
        <div className="card p-5">
          <h3 className="font-display text-[20px]">How people are ranked</h3>
          <ul className="mt-3 space-y-1.5 text-[13px] text-ink-2">
            {[
              ["Same school", "+30"], ["Same IIT/NIT/IIIT/IIM network", "+8"], ["Same past company", "+22"], ["Sector you chose / your skills imply", "up to +20"],
              ["Their product uses your skills", "up to +6"], ["Founder's role fits what you want (e.g. CTO for engineers)", "+8"], ["Same city / hometown", "+6 / +8"],
              ["Shared interests", "up to +10"], ["Hiring now / stage you prefer", "+5 / +4"],
            ].map(([a, b]) => (
              <li key={a} className="flex justify-between border-b border-line/50 pb-1"><span>{a}</span><span className="font-mono text-ink">{b}</span></li>
            ))}
          </ul>
          <p className="mt-3 text-[12.5px] text-ink-3">Score = 100 × (1 − e^(−points/45)), so a single strong tie lands mid-table and several ties rise to the top. Only <em>shared</em> facts can appear in an email.</p>
        </div>
        <div className="card p-5">
          <h3 className="font-display text-[20px]">Known limitations</h3>
          <ul className="mt-3 list-disc space-y-1.5 pl-4 text-[13px] text-ink-2">
            <li>39 companies is a curated sample, not a market map. The 167-company YC pool is the next batch to curate.</li>
            <li>Education is missing for about half of founders: the public sources didn&apos;t state it, so it&apos;s left blank rather than guessed.</li>
            <li>Founder hometowns and interests are rarely public, so those ties seldom fire.</li>
            <li>The hosted demo can&apos;t reach a local model, so it drafts with the grounded template. Run locally with Ollama for AI drafts.</li>
            <li>Rule-based CV reading misses unusual layouts. The editable "What Sutra read" panel is the safety net.</li>
            <li>Reply tracking is manual: there&apos;s no inbox sync yet.</li>
          </ul>
        </div>
      </section>
    </div>
  );
}
