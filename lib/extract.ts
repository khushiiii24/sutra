/**
 * Rule-based CV reader. Runs everywhere (no model needed) and is the fallback
 * when no local LLM is available. When Ollama is running, its output is merged
 * on top of this (see lib/llm.ts) — rules give precision, the model gives recall.
 */
import type { EducationEntry, Profile, Project } from "./types";
import {
  INDIAN_CITIES,
  KNOWN_COMPANIES,
  KNOWN_INTERESTS,
  KNOWN_SKILLS,
  SCHOOL_PATTERNS,
  companyKey,
  normalizeCity,
  normalizeSchool,
} from "./taxonomy";

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

function uniqBy<T>(arr: T[], key: (t: T) => string): T[] {
  const seen = new Set<string>();
  return arr.filter((x) => {
    const k = key(x);
    if (!k || seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

const SECTION_RE =
  /^(education|academics?|experience|work experience|professional experience|internships?|employment|projects?|personal projects|skills|technical skills|achievements|awards|certifications?|publications?|positions of responsibility|leadership|extra[- ]?curricular|activities|interests|hobbies|summary|profile|objective|about me|volunteering|coursework)\b[:\s]*$/i;

function splitSections(text: string): Record<string, string> {
  const out: Record<string, string> = { _head: "" };
  let cur = "_head";
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    const m = line.length < 40 ? line.match(SECTION_RE) : null;
    if (m) {
      const k = m[1].toLowerCase();
      cur = /intern|experience|employment/.test(k)
        ? "experience"
        : /project/.test(k)
          ? "projects"
          : /skill/.test(k)
            ? "skills"
            : /educat|academ|coursework/.test(k)
              ? "education"
              : /interest|hobb|extra|activit|volunteer|leadership|positions/.test(k)
                ? "interests"
                : k;
      out[cur] = out[cur] ?? "";
      continue;
    }
    out[cur] = (out[cur] ?? "") + line + "\n";
  }
  return out;
}

function findName(text: string): string {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean).slice(0, 8);
  for (const l of lines) {
    if (/@|\d{4}|http|resume|curriculum|vitae|\|/i.test(l)) continue;
    const words = l.split(/\s+/);
    if (words.length >= 2 && words.length <= 4 && words.every((w) => /^[A-Za-z][A-Za-z.'-]*$/.test(w))) {
      return words.map((w) => (w === w.toUpperCase() ? w[0] + w.slice(1).toLowerCase() : w)).join(" ");
    }
  }
  return "";
}

const DEGREE_RE =
  /\b(B\.?\s?Tech|B\.?\s?E\b|M\.?\s?Tech|Dual Degree|B\.?\s?Sc|M\.?\s?Sc|BBA|MBA|BCA|MCA|B\.?\s?Des|M\.?\s?Des|B\.?\s?Com|B\.?\s?A\b|M\.?\s?S\b|Ph\.?\s?D|Bachelor[^,\n]{0,40}|Master[^,\n]{0,40})/i;

function findEducation(text: string, sections: Record<string, string>): EducationEntry[] {
  const hay = (sections.education || "") + "\n" + text;
  const found: EducationEntry[] = [];
  for (const re of SCHOOL_PATTERNS) {
    re.lastIndex = 0;
    let m: RegExpExecArray | null;
    while ((m = re.exec(hay))) {
      const school = normalizeSchool(m[0]);
      if (!school || school.length < 3) continue;
      // look around the match for degree + year
      const win = hay.slice(Math.max(0, m.index - 140), m.index + 200);
      const deg = win.match(DEGREE_RE)?.[0]?.replace(/\s+/g, " ").trim();
      const years = win.match(/\b(19|20)\d{2}\b/g);
      found.push({ school, degree: deg, year: years ? years[years.length - 1] : undefined });
    }
  }
  return uniqBy(found, (e) => e.school).slice(0, 4);
}

const stripUrls = (t: string) => t.replace(/(?:https?:\/\/)?(?:www\.)?[\w-]+\.(?:com|in|io|ai|dev|org|co|me)(?:\/\S*)?/gi, " ").replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, " ");

function findCompanies(text: string, sections: Record<string, string>, schools: string[]): string[] {
  const hay = stripUrls((sections.experience || "") + "\n" + text);
  const hits: { name: string; idx: number }[] = [];
  for (const c of KNOWN_COMPANIES) {
    const short = c.length <= 4;
    const re = new RegExp(`(^|[^A-Za-z])${esc(c)}(?![A-Za-z])`, short ? "g" : "gi");
    const m = re.exec(hay);
    if (m) hits.push({ name: c, idx: m.index });
  }
  // "Software Intern at Foo Labs" / "Foo Labs — Intern"
  const atRe = /\b(?:intern|engineer|developer|analyst|associate|fellow|consultant|designer|manager|founder|co-founder|researcher)\b[^\n]{0,20}?\b(?:at|@)\s+([A-Z][\w&.'-]*(?:\s+[A-Z][\w&.'-]*){0,3})/g;
  let m: RegExpExecArray | null;
  while ((m = atRe.exec(hay))) hits.push({ name: m[1].trim(), idx: m.index });
  const schoolKeys = new Set(schools.map((s) => s.toLowerCase()));
  return uniqBy(
    hits.sort((a, b) => a.idx - b.idx).map((h) => h.name),
    (n) => companyKey(n)
  )
    .filter((n) => !schoolKeys.has(n.toLowerCase()) && !/university|institute|college|school/i.test(n))
    .slice(0, 10);
}

function findList(text: string, vocab: string[], caseSensitiveShort = true): string[] {
  const out: string[] = [];
  for (const v of vocab) {
    const short = v.length <= 2 || (caseSensitiveShort && /^[A-Z]{1,4}$/.test(v)) || v === "Go" || v === "R" || v === "C";
    const re = new RegExp(`(^|[^A-Za-z0-9+#])${esc(v)}(?![A-Za-z0-9+#])`, short ? "" : "i");
    if (re.test(text)) out.push(v);
  }
  return out;
}

function findSkills(text: string, sections: Record<string, string>): string[] {
  const skillsText = sections.skills || "";
  const primary = findList(skillsText, KNOWN_SKILLS);
  const rest = findList(text, KNOWN_SKILLS).filter((s) => !["C", "R", "Go"].includes(s));
  const merged = uniqBy([...primary, ...rest], (s) => s.toLowerCase());
  // collapse obvious duplicates
  return merged.filter((s) => !(s === "Golang" && merged.includes("Go")) && !(s === "LLM" && merged.includes("LLMs"))).slice(0, 18);
}

const TECHY = new Set(["machine learning", "nlp", "speech", "hardware", "consumer apps", "research", "quantum computing", "open source", "robotics", "competitive programming", "hackathons"]);
function findInterests(text: string, sections: Record<string, string>, about: string): string[] {
  const focused = ((sections.interests || "") + "\n" + about).toLowerCase();
  const fromFocused = findList(focused, KNOWN_INTERESTS, false);
  // elsewhere in the CV, only count hobby-type words (tech terms there are skills, not interests)
  const fromRest = findList(text.toLowerCase(), KNOWN_INTERESTS.filter((i) => !TECHY.has(i)), false);
  return Array.from(new Set([...fromFocused, ...(sections.interests ? [] : fromRest)])).slice(0, 10);
}

function findProjects(sections: Record<string, string>): Project[] {
  const block = sections.projects;
  if (!block) return [];
  const lines = block.split("\n").map((l) => l.trim()).filter(Boolean);
  const out: Project[] = [];
  for (let i = 0; i < lines.length && out.length < 4; i++) {
    const l = lines[i].replace(/^[•\-*▪◦●]\s*/, "");
    const isBullet = /^[•\-*▪◦●]/.test(lines[i]);
    // a title line: short, not a bullet, not a sentence
    if (!isBullet && l.length >= 3 && l.length <= 70 && !/[.]$/.test(l) && /[A-Za-z]/.test(l)) {
      const name = l.split(/\s+[|–—-]\s+|\s*\(|:\s/)[0].trim();
      if (name.length < 3 || name.split(" ").length > 7) continue;
      const desc = lines[i + 1] ? lines[i + 1].replace(/^[•\-*▪◦●]\s*/, "") : undefined;
      out.push({ name, description: desc && desc.length > 12 ? desc.slice(0, 160) : undefined });
    }
  }
  return uniqBy(out, (p) => p.name.toLowerCase());
}

function findCity(text: string): string {
  const head = text.slice(0, 600);
  for (const c of INDIAN_CITIES) {
    if (new RegExp(`\\b${esc(c)}\\b`, "i").test(head)) return normalizeCity(c);
  }
  return "";
}

export function extractProfile(text: string, about = ""): Partial<Profile> {
  const clean = text.replace(/\u0000/g, "").replace(/[ \t]+/g, " ");
  const sections = splitSections(clean);
  const education = findEducation(clean, sections);
  const email = clean.match(/[\w.+-]+@[\w-]+\.[\w.-]+/)?.[0] ?? "";
  const links = Array.from(
    new Set((clean.match(/(?:https?:\/\/)?(?:www\.)?(?:linkedin\.com\/in|github\.com)\/[\w-]+/gi) ?? []).map((l) => l.replace(/^(?!https?:)/, "https://")))
  ).slice(0, 4);
  return {
    name: findName(clean),
    email,
    city: findCity(clean),
    education,
    companies: findCompanies(clean, sections, education.map((e) => e.school)),
    skills: findSkills(clean, sections),
    interests: findInterests(clean, sections, about),
    projects: findProjects(sections),
    links,
    extractedWith: "rules",
  };
}

/** Merge two partial profiles, preferring non-empty scalars from `a` and unioning lists. */
export function mergeProfiles(a: Partial<Profile>, b: Partial<Profile>): Partial<Profile> {
  const pick = (x?: string, y?: string) => (x && x.trim() ? x : y || "");
  const union = (x: string[] = [], y: string[] = [], key = (s: string) => s.toLowerCase()) =>
    uniqBy([...x, ...y].filter(Boolean), key);
  const edu = uniqBy(
    [...(a.education ?? []), ...(b.education ?? [])].map((e) => ({ ...e, school: normalizeSchool(e.school) })),
    (e) => e.school
  );
  return {
    ...b,
    ...a,
    name: pick(a.name, b.name),
    email: pick(a.email, b.email),
    city: normalizeCity(pick(a.city, b.city)),
    hometown: pick(a.hometown, b.hometown),
    education: edu,
    companies: union(a.companies, b.companies, companyKey),
    skills: union(a.skills, b.skills),
    interests: union(a.interests, b.interests),
    projects: uniqBy([...(a.projects ?? []), ...(b.projects ?? [])], (p) => p.name.toLowerCase()).slice(0, 5),
    links: union(a.links, b.links),
  };
}

/**
 * Keep only model-extracted facts that are actually present in the CV text.
 * Stops a local LLM from slipping invented schools/companies into the profile.
 */
export function groundToText(p: Partial<Profile>, text: string): Partial<Profile> {
  const hay = " " + text.toLowerCase().replace(/[^a-z0-9+#.]+/g, " ") + " ";
  const present = (v?: string) => {
    if (!v) return false;
    const n = v.toLowerCase().replace(/[^a-z0-9+#.]+/g, " ").trim();
    if (!n) return false;
    if (hay.includes(` ${n} `)) return true;
    const words = n.split(" ").filter((w) => w.length > 2 && !["the", "and", "of", "for", "at", "institute", "university", "technology", "college"].includes(w));
    return words.length > 0 && words.every((w) => hay.includes(` ${w} `) || hay.includes(` ${w}`));
  };
  return {
    ...p,
    name: present(p.name) ? p.name : "",
    email: p.email && text.includes(p.email) ? p.email : "",
    city: present(p.city) ? p.city : "",
    education: (p.education ?? []).filter((e) => present(e.school) || present(normalizeSchool(e.school))),
    companies: (p.companies ?? []).filter(present),
    skills: (p.skills ?? []).filter(present),
    interests: (p.interests ?? []).filter(present),
    projects: (p.projects ?? []).filter((x) => present(x.name)),
    links: (p.links ?? []).filter((l) => text.toLowerCase().includes(l.toLowerCase().replace(/^https?:\/\//, "").replace(/^www\./, ""))),
  };
}
