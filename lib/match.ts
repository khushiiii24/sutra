/**
 * Explainable ranking. Every point a founder earns comes from a named Reason,
 * so the UI can show *why* someone ranks high and the email writer can only
 * use overlaps that actually exist.
 */
import type { Company, Founder, Match, Profile, Reason } from "./types";
import { SIGNALS, companyKey, expandCompanyTags, normalizeSchool, sameMetro, schoolNetwork, tagLabel } from "./taxonomy";

export const WEIGHTS = {
  school: 30,
  schoolExtra: 6,
  schoolNetwork: 8,
  company: 22,
  companyExtra: 6,
  sectorChosen: 7, // per matching sector the user picked (cap below)
  sectorInferred: 4, // per sector inferred from skills/projects (cap below)
  sectorCap: 20,
  skill: 3, // user skill mentioned in company copy
  skillCap: 6,
  role: 8,
  hiring: 5,
  stage: 4,
  city: 6,
  hometown: 8,
  interest: 5,
  interestCap: 10,
};

/** Signals → sector tags with a weight: chosen sectors 1.0, inferred 0.6 */
export function userSectorSignals(p: Profile): Map<string, "chosen" | "inferred"> {
  const out = new Map<string, "chosen" | "inferred">();
  for (const t of p.sectors) out.set(t, "chosen");
  const hay = [
    ...p.skills,
    ...p.interests,
    ...p.projects.map((x) => `${x.name} ${x.description ?? ""}`),
    p.about,
  ]
    .join(" \n ")
    .toLowerCase();
  for (const [kw, tags] of Object.entries(SIGNALS)) {
    const re = new RegExp(`(^|[^a-z0-9])${kw.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&")}([^a-z0-9]|$)`);
    if (re.test(hay)) for (const t of tags) if (!out.has(t)) out.set(t, "inferred");
  }
  return out;
}

function roleFit(target: Profile["targetRole"], founderRole: string): string | null {
  const r = founderRole.toLowerCase();
  const isCTO = /cto|technolog|architect/.test(r);
  const isCEO = /ceo|founder & ceo|co-ceo/.test(r);
  const isCPO = /cpo|product/.test(r);
  const isCOO = /coo|operat|cbo|growth/.test(r);
  switch (target) {
    case "Software Engineering":
    case "AI / ML":
      if (isCTO) return "CTO — closest to engineering hiring";
      break;
    case "Product":
      if (isCPO) return "Leads product";
      if (isCEO) return "CEO — owns product direction";
      break;
    case "Design":
      if (isCPO) return "Leads product & design";
      break;
    case "Growth & Marketing":
      if (isCOO) return "Runs growth / business";
      if (isCEO) return "CEO — owns growth";
      break;
    case "Founder's Office":
      if (isCEO || isCOO) return "Runs the founder's office";
      break;
  }
  return null;
}

export function scoreFounder(p: Profile, f: Founder, c: Company, signals = userSectorSignals(p)): Match {
  const reasons: Reason[] = [];
  const W = WEIGHTS;

  // 1) Schools
  const mySchools = p.education.map((e) => normalizeSchool(e.school)).filter(Boolean);
  const theirSchools = f.education.map(normalizeSchool);
  const sharedSchools = mySchools.filter((s) => theirSchools.includes(s));
  sharedSchools.forEach((s, i) =>
    reasons.push({
      kind: "school",
      label: s,
      detail: `You both studied at ${s}`,
      points: i === 0 ? W.school : W.schoolExtra,
      shared: true,
    })
  );
  if (!sharedSchools.length) {
    const myNets = new Set(mySchools.map(schoolNetwork).filter(Boolean));
    const net = theirSchools.map(schoolNetwork).find((n) => n && myNets.has(n));
    if (net) {
      const theirs = theirSchools.find((s) => schoolNetwork(s) === net)!;
      reasons.push({
        kind: "school-network",
        label: `${net} network`,
        detail: `Fellow ${net} alum (they went to ${theirs})`,
        points: W.schoolNetwork,
        shared: true,
      });
    }
  }

  // 2) Companies (their past companies, or their current startup)
  const myCos = p.companies.map((x) => ({ raw: x, key: companyKey(x) }));
  const theirCos = [...f.past, c.name].map((x) => ({ raw: x, key: companyKey(x) }));
  const sharedCos = myCos.filter((m) => theirCos.some((t) => t.key === m.key));
  sharedCos.forEach((m, i) => {
    const isTheirStartup = companyKey(c.name) === m.key;
    reasons.push({
      kind: "company",
      label: isTheirStartup ? `Ex-${m.raw}` : `Both ex-${m.raw}`,
      detail: isTheirStartup ? `You have worked at ${c.name} before` : `You both worked at ${m.raw}`,
      points: i === 0 ? W.company : W.companyExtra,
      shared: true,
    });
  });

  // 3) Sector fit
  const ctags = expandCompanyTags(c.tags);
  let sectorPts = 0;
  const sectorHits: string[] = [];
  for (const [tag, how] of signals) {
    if (ctags.has(tag)) {
      sectorPts += how === "chosen" ? W.sectorChosen : W.sectorInferred;
      sectorHits.push(tag);
    }
  }
  if (sectorHits.length) {
    const labels = sectorHits.slice(0, 2).map(tagLabel);
    reasons.push({
      kind: "sector",
      label: labels.join(" · "),
      detail: `${c.name} works in ${labels.join(" and ")} — ${
        sectorHits.some((t) => signals.get(t) === "chosen") ? "a space you said you want" : "a match for your skills and projects"
      }`,
      points: Math.min(W.sectorCap, sectorPts),
      shared: false,
    });
  }

  // 4) Skills that the company copy mentions
  const copy = `${c.oneLiner} ${c.description} ${c.tags.join(" ")}`.toLowerCase();
  const skillHits = p.skills.filter(
    (s) => s.length > 2 && new RegExp(`(^|[^a-z0-9])${s.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}([^a-z0-9]|$)`).test(copy)
  );
  if (skillHits.length) {
    reasons.push({
      kind: "skill",
      label: skillHits.slice(0, 2).join(", "),
      detail: `Their product leans on ${skillHits.slice(0, 3).join(", ")} — skills on your CV`,
      points: Math.min(W.skillCap, skillHits.length * W.skill),
      shared: false,
    });
  }

  // 5) Role fit
  const rf = roleFit(p.targetRole, f.role);
  if (rf) reasons.push({ kind: "role", label: f.role.replace(/^Co-founder & /, ""), detail: rf, points: W.role, shared: false });

  // 6) Hiring / stage
  if (c.hiring) reasons.push({ kind: "hiring", label: "Hiring", detail: `${c.name} has open roles on its YC page`, points: W.hiring, shared: false });
  if (p.stages.length && p.stages.includes(c.stage))
    reasons.push({ kind: "stage", label: c.stage, detail: `${c.stage}-stage, which you prefer`, points: W.stage, shared: false });

  // 7) Place
  if (p.city && sameMetro(p.city, c.city))
    reasons.push({ kind: "city", label: c.city, detail: `You're both in ${c.city}`, points: W.city, shared: true });
  if (p.hometown && f.hometown && sameMetro(p.hometown, f.hometown))
    reasons.push({ kind: "hometown", label: `From ${f.hometown}`, detail: `You both grew up in ${f.hometown}`, points: W.hometown, shared: true });

  // 8) Interests
  const mine = new Set(p.interests.map((i) => i.toLowerCase()));
  const sharedInterests = f.interests.filter((i) => mine.has(i.toLowerCase()));
  if (sharedInterests.length)
    reasons.push({
      kind: "interest",
      label: sharedInterests.slice(0, 2).join(", "),
      detail: `Shared interest in ${sharedInterests.join(", ")}`,
      points: Math.min(W.interestCap, sharedInterests.length * W.interest),
      shared: true,
    });

  const raw = reasons.reduce((s, r) => s + r.points, 0);
  // Saturating curve: 30 raw ≈ 49, 60 ≈ 74, 90 ≈ 87. Keeps scores readable.
  const score = Math.round(100 * (1 - Math.exp(-raw / 45)));
  reasons.sort((a, b) => b.points - a.points);
  return { founder: f, company: c, score, raw, reasons };
}

export function rankFounders(p: Profile, founders: Founder[], companyById: Map<string, Company>): Match[] {
  const signals = userSectorSignals(p);
  return founders
    .map((f) => scoreFounder(p, f, companyById.get(f.companyId)!, signals))
    .sort((a, b) => b.raw - a.raw || a.founder.name.localeCompare(b.founder.name));
}
