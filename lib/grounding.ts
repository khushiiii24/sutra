/**
 * Truth check. Every proper noun, acronym and number in a draft must appear in
 * the facts we gave the writer (the user's profile, the founder's profile, the
 * company record). Anything else is flagged so the user can fix it before
 * sending. Runs in the browser on every keystroke and on the server after
 * every LLM generation.
 */
import type { Company, Founder, Match, Profile, TruthCheck } from "./types";
import { ASK } from "./templates";

export interface Facts {
  user: {
    name: string;
    schools: string[];
    degrees: string[];
    companies: string[];
    skills: string[];
    projects: { name: string; description?: string }[];
    city: string;
    targetRole: string;
    ask: string;
    interests: string[];
    links: string[];
  };
  founder: { name: string; firstName: string; role: string; education: string[]; past: string[]; bio: string };
  company: { name: string; oneLiner: string; description: string; sector: string; city: string; hiring: boolean | null; tags: string[] };
  overlaps: string[]; // shared, true facts in plain words
  angles: string[]; // non-shared reasons (sector, skills, hiring)
}

export function buildFacts(p: Profile, m: Match): Facts {
  const f: Founder = m.founder;
  const c: Company = m.company;
  return {
    user: {
      name: p.name,
      schools: p.education.map((e) => e.school),
      degrees: p.education.map((e) => [e.degree, e.year].filter(Boolean).join(" ")).filter(Boolean),
      companies: p.companies,
      skills: p.skills.slice(0, 10),
      projects: p.projects.slice(0, 3),
      city: p.city,
      targetRole: p.targetRole,
      ask: ASK[p.targetRole],
      interests: p.interests.slice(0, 6),
      links: p.links,
    },
    founder: { name: f.name, firstName: f.firstName, role: f.role, education: f.education, past: f.past, bio: f.bio },
    company: { name: c.name, oneLiner: c.oneLiner, description: c.description, sector: c.sector, city: c.city, hiring: c.hiring, tags: c.tags },
    overlaps: m.reasons.filter((r) => r.shared).map((r) => r.detail),
    angles: m.reasons.filter((r) => !r.shared).map((r) => r.detail),
  };
}

// Words that are capitalised for grammatical reasons, not because they're names.
const COMMON = new Set(
  `a about above after again ah all also always am an and any anything are as at be because been before being below best between both but by can cheers could dear did do does doing done during each even ever every few for from further had has have having he hello her here hey hi him his how however i i'd i'll i'm i've if in into is it it's its just kind know last let let's like looking love many may me might more most much my need never next no nor not now of off often on once one only or other our out over own please quick quickly really recently regards same see she should since so some still such sure than thank thanks that that's the their them then there these they this those though through thus to today too truly under until up us very want was way we we're were what when where which while who whom why will with would yes yet you you're your yours warmly best wishes sincerely happy glad excited keen curious honestly currently right first second also absolutely totally p.s ps
  monday tuesday wednesday thursday friday saturday sunday january february march april june july august september october november december
  india indian bharat linkedin github resume cv portfolio email mail call chat coffee zoom meet google-meet ai ml llm llms api apis ui ux saas b2b b2c yc
  software engineering engineer engineers product design designer growth marketing founder founders founder's office intern internship interns team startup startups company
  ceo cto coo cpo cbo md co-founder cofounder sde sde-1 swe full-stack backend frontend mobile data research
  back small world bumping either plan buried inbox inboxes busy still keen whatever easier easy short trial task unpaid week weeks month months year years minute minutes call reply line one-line fellow sister campus alum alumni student graduate grad b.tech btech degree work job role roles problem problems spend next kind exactly genuinely truly up close how operates operate saw noticed built building build made shipping ship worked working most part caught eye judge earn reaching reach out share happy start begin open able great good nice cool amazing interesting impressive impressed admire following followed follow`.split(/\s+/)
);

const norm = (s: string) => s.toLowerCase().replace(/[’']/g, "'").replace(/[^a-z0-9'+#.\- ]/g, " ").replace(/\s+/g, " ").trim();

export function factsCorpus(f: Facts): string {
  const parts: string[] = [
    f.user.name, ...f.user.schools, ...f.user.degrees, ...f.user.companies, ...f.user.skills,
    ...f.user.projects.flatMap((p) => [p.name, p.description ?? ""]), f.user.city, f.user.targetRole, f.user.ask,
    ...f.user.interests, ...f.user.links,
    f.founder.name, f.founder.role, ...f.founder.education, ...f.founder.past, f.founder.bio,
    f.company.name, f.company.oneLiner, f.company.description, f.company.sector, f.company.city, ...f.company.tags,
    ...f.overlaps, ...f.angles,
  ];
  return " " + norm(parts.join(" | ")) + " ";
}

/** Pull out the things worth checking: Capitalised Phrases, ACRONYMS, numbers. */
export function candidateEntities(text: string): string[] {
  const out = new Set<string>();
  const body = text.replace(/https?:\/\/\S+|[\w.+-]+@[\w-]+\.[\w.-]+|\b[\w-]+\.(?:com|in|io|ai|dev|app|org|co)\/\S*/g, " ");
  // A token may contain inner dots (Next.js, B.Tech) but never ends with one,
  // and tokens only join across single spaces — so phrases never span sentences.
  const TOKEN = "[A-Z][\\w'’+#&-]*(?:\\.[A-Za-z]+)*";
  const re = new RegExp(`${TOKEN}(?: (?:of |de |and |& )?${TOKEN})*`, "g");
  for (const line of body.split(/\n+/)) {
    let m: RegExpExecArray | null;
    while ((m = re.exec(line))) {
      const before = line.slice(0, m.index);
      const sentenceStart = /^\s*$|[.!?:—–-]\s*$|^\s*[(\["“]$/.test(before);
      let phrase = m[0].replace(/[’']s$/, "");
      const words = phrase.split(" ");
      while (words.length && COMMON.has(norm(words[0]))) words.shift();
      while (words.length && COMMON.has(norm(words[words.length - 1])) && words.length > 1 && !/^[A-Z]{2,}/.test(words[words.length - 1])) words.pop();
      phrase = words.join(" ");
      if (!phrase) continue;
      if (words.length === 1) {
        const w = norm(phrase);
        if (COMMON.has(w)) continue;
        // capitalised only because it starts a sentence, and looks like an ordinary word
        if (sentenceStart && words[0] === m[0].split(" ")[0] && /(?:ly|ing|ed|ful|ness|less)$/.test(w)) continue;
      }
      out.add(phrase);
    }
  }
  // numbers with meaning ($3B, 20K+, 2019, 50%)
  const nums = body.match(/[$₹]?\d[\d,.]*\s?(?:%|k\+?|m\+?|b\+?|cr\b|crore|lakh|x\b)?/gi) ?? [];
  for (const n of nums) {
    const t = n.trim().replace(/[.,]$/, "");
    if (/^\d{1,2}$/.test(t)) continue; // "15 minutes", "2 weeks"
    out.add(t);
  }
  return Array.from(out);
}

export function truthCheck(draft: string, facts: Facts): TruthCheck {
  const corpus = factsCorpus(facts);
  const checked: string[] = [];
  const unknown: string[] = [];
  for (const e of candidateEntities(draft)) {
    const n = norm(e).replace(/^ex-/, "");
    if (!n) continue;
    const words = n.split(" ").filter((w) => !COMMON.has(w));
    const ok =
      corpus.includes(` ${n} `) ||
      corpus.includes(n) ||
      (words.length > 0 && words.every((w) => corpus.includes(w)));
    (ok ? checked : unknown).push(e);
  }
  return { ok: unknown.length === 0, checked, unknown };
}
