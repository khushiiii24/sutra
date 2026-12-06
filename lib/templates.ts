/**
 * Deterministic drafting — used when no local LLM is running (e.g. on the
 * hosted demo) and as a safety net when an LLM draft fails the truth check.
 * Everything it says comes straight from Facts, so it always passes.
 */
import type { Match, Profile, Tone } from "./types";

export const ASK: Record<Profile["targetRole"], string> = {
  "Software Engineering": "a software engineering internship",
  "AI / ML": "an AI/ML engineering internship",
  Product: "a product internship",
  Design: "a design internship",
  "Growth & Marketing": "a growth internship",
  "Founder's Office": "a founder's office role",
};

function article(word: string): "a" | "an" {
  if (/^[A-Z][a-z]/.test(word)) return /^[AEIOU]/.test(word) ? "an" : "a"; // a word: Bachelor, Master
  return /^[AEFHILMNORSX]/.test(word) ? "an" : "a"; // an acronym: MBA, M.Tech, B.Tech
}

function pickHook(p: Profile, m: Match): { line: string; subject: string; facts: string[]; kind?: string } | null {
  const r = m.reasons.find((x) => x.shared);
  const c = m.company.name;
  if (!r) return null;
  switch (r.kind) {
    case "school":
      return { line: `Fellow ${r.label} person here.`, subject: `${r.label} → ${c}`, facts: [r.detail], kind: "school" };
    case "school-network": {
      const mine = p.education.find((e) => /^(IIT|NIT|IIIT|IIM)\b/.test(e.school))?.school;
      return { line: `I'm at ${mine ?? "a sister campus"} — a fellow ${r.label.replace(" network", "")} alum reaching out because ${c} is high on my list.`, subject: `Fellow ${r.label.replace(" network", "")} alum, keen on ${c}`, facts: [r.detail] };
    }
    case "company": {
      const co = r.label.replace(/^(Both ex-|Ex-)/, "");
      return co.toLowerCase() === c.toLowerCase()
        ? { line: `I've worked at ${c} before, so I've seen up close how the team operates.`, subject: `Back at ${c}?`, facts: [r.detail] }
        : { line: `We both spent time at ${co} — I saw that's where you were before ${c}.`, subject: `${co} → ${c}`, facts: [r.detail] };
    }
    case "city":
      return { line: `I'm based in ${r.label} as well, and ${c} keeps coming up as one of the teams I'd most like to learn from.`, subject: `${p.targetRole} at ${c}`, facts: [r.detail] };
    case "hometown":
      return { line: `Small world — I'm also from ${r.label.replace(/^From /, "")}.`, subject: `From ${r.label.replace(/^From /, "")}, keen on ${c}`, facts: [r.detail] };
    case "interest":
      return { line: `I noticed you're into ${r.label} — so am I, and it's part of why ${c} caught my eye.`, subject: `${r.label} + ${c}`, facts: [r.detail] };
    default:
      return null;
  }
}

function proofLine(p: Profile, m: Match): { line: string; facts: string[] } {
  const proj = p.projects[0];
  const relevant = p.skills.filter((s) => `${m.company.oneLiner} ${m.company.description}`.toLowerCase().includes(s.toLowerCase()));
  const skills = (relevant.length ? relevant : p.skills).slice(0, 3);
  if (proj) {
    const what = proj.description ? ` — ${proj.description.replace(/\.$/, "").replace(/^[A-Z]/, (x) => x.toLowerCase())}` : "";
    return { line: `Recently I built ${proj.name}${what}.`, facts: [`Project: ${proj.name}`] };
  }
  if (p.companies.length) {
    return {
      line: `Most recently I was at ${p.companies[0]}${skills.length ? `, working mostly with ${skills.join(", ")}` : ""}.`,
      facts: [`Worked at ${p.companies[0]}`],
    };
  }
  if (skills.length) return { line: `I work mostly with ${skills.join(", ")}.`, facts: [`Skills: ${skills.join(", ")}`] };
  return { line: "", facts: [] };
}

function companyLine(m: Match): string {
  const c = m.company;
  const sector = m.reasons.find((r) => r.kind === "sector");
  const ol = c.oneLiner.trim().replace(/[.\s]+$/, "");
  const what = ol ? (/^[A-Z][a-z]/.test(ol) && !/^India/.test(ol) ? ol[0].toLowerCase() + ol.slice(1) : ol) : c.sector.toLowerCase();
  if (sector) return `${c.name}'s work (${what}) is exactly the kind of problem I want to spend the next few months on.`;
  return `What ${c.name} is building (${what}) is a problem I'd genuinely like to work on.`;
}

export function templateDraft(p: Profile, m: Match, tone: Tone = "warm"): { subject: string; body: string; factsUsed: string[] } {
  const first = m.founder.firstName;
  const hook = pickHook(p, m);
  const proof = proofLine(p, m);
  const ask = ASK[p.targetRole];
  const c = m.company.name;
  const school = p.education[0];
  const firstName = p.name.split(" ")[0];
  let intro = `I'm ${firstName}.`;
  if (school) {
    const done = school.year && Number(school.year) < new Date().getFullYear();
    const deg = school.degree ? `${article(school.degree)} ${school.degree} ` : "";
    const where = hook?.kind === "school" ? "there" : done ? `from ${school.school}` : `at ${school.school}`;
    intro = done
      ? `I'm ${firstName}${deg ? `, ${deg}graduate` : ""} ${where}.`
      : `I'm ${firstName}${deg ? `, ${deg}student` : ""} ${where}.`;
    if (!deg && hook?.kind === "school") intro = `I'm ${firstName}.`;
  }

  const subject = hook?.subject ?? `${ask.replace(/^an? /, "")} at ${c}?`.replace(/^./, (x) => x.toUpperCase());
  const lines: string[] = [`Hi ${first},`, ""];

  if (tone === "concise") {
    lines.push(`${hook ? hook.line + " " : ""}${intro} ${proof.line}`.trim());
    lines.push("");
    lines.push(`Would you be open to a 15-minute call about ${ask} at ${c}?`);
  } else if (tone === "bold") {
    lines.push(hook ? `${hook.line} ${intro}` : intro);
    lines.push("");
    lines.push(proof.line ? `${proof.line} ${companyLine(m)}` : companyLine(m));
    lines.push("");
    lines.push(`I'd like to earn ${ask} at ${c}. Happy to start with a small unpaid trial task this week so you can judge the work, not the CV.`);
  } else {
    lines.push(hook ? `${hook.line} ${intro}` : intro);
    lines.push("");
    if (proof.line) lines.push(proof.line + " " + companyLine(m));
    else lines.push(companyLine(m));
    lines.push("");
    lines.push(`Would you be open to a 15-minute chat about ${ask} at ${c}? I can share my CV or do a short trial task first — whatever is easier for you.`);
  }
  lines.push("", "Thanks,", p.name);
  if (p.links[0]) lines.push(p.links[0].replace(/^https?:\/\//, ""));

  return {
    subject,
    body: lines.join("\n").replace(/\n{3,}/g, "\n\n"),
    factsUsed: [...(hook?.facts ?? []), ...proof.facts, `${c}: ${m.company.oneLiner || m.company.sector}`],
  };
}

export function followUpDraft(p: Profile, m: Match): { subject: string; body: string } {
  return {
    subject: `Re: ${m.company.name}`,
    body: [
      `Hi ${m.founder.firstName},`,
      "",
      `Bumping this in case it got buried — I know inboxes at ${m.company.name} must be busy.`,
      `Still very keen on ${ASK[p.targetRole]}; a one-line reply either way would help me plan.`,
      "",
      "Thanks,",
      p.name,
    ].join("\n"),
  };
}
