/**
 * Pure (browser + Node) helpers for guessing work email addresses.
 *
 * Priors are rough frequencies for founder addresses at small Indian startups,
 * where first@domain dominates. They only order the guesses; verification
 * (MX + SMTP RCPT + catch-all test, see scripts/verify-lib.mjs) decides.
 */

export const PATTERNS = [
  { id: "first", prior: 0.42, make: (f, l) => f },
  { id: "first.last", prior: 0.2, make: (f, l) => (l ? `${f}.${l}` : null) },
  { id: "firstlast", prior: 0.1, make: (f, l) => (l ? `${f}${l}` : null) },
  { id: "flast", prior: 0.08, make: (f, l) => (l ? `${f[0]}${l}` : null) },
  { id: "firstl", prior: 0.06, make: (f, l) => (l ? `${f}${l[0]}` : null) },
  { id: "f.last", prior: 0.05, make: (f, l) => (l ? `${f[0]}.${l}` : null) },
  { id: "first_last", prior: 0.04, make: (f, l) => (l ? `${f}_${l}` : null) },
  { id: "last", prior: 0.03, make: (f, l) => l || null },
  { id: "last.first", prior: 0.02, make: (f, l) => (l ? `${l}.${f}` : null) },
];

export function cleanNamePart(s) {
  return (s || "")
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z]/g, "");
}

/** @returns {{email:string, pattern:string, prior:number}[]} */
export function emailCandidates(firstName, lastName, domain) {
  const f = cleanNamePart(firstName);
  const l = cleanNamePart(lastName);
  if (!f || !domain) return [];
  const seen = new Set();
  const out = [];
  for (const p of PATTERNS) {
    const local = p.make(f, l);
    if (!local || local.length < 2) continue;
    const email = `${local}@${domain}`;
    if (seen.has(email)) continue;
    seen.add(email);
    out.push({ email, pattern: p.id, prior: p.prior });
  }
  const total = out.reduce((s, c) => s + c.prior, 0) || 1;
  return out.map((c) => ({ ...c, prior: Math.round((c.prior / total) * 100) / 100 }));
}

/** Turn verification results into one best guess + a confidence number. */
export function pickBest(candidates, { catchAll, mx }) {
  if (!mx || mx.length === 0) return { best: null, confidence: 0, status: "no_mx" };
  const valid = candidates.filter((c) => c.status === "valid");
  if (valid.length) {
    const top = valid.sort((a, b) => b.prior - a.prior)[0];
    return { best: top.email, confidence: valid.length === 1 ? 0.95 : 0.85, status: "valid" };
  }
  const top = [...candidates].sort((a, b) => b.prior - a.prior)[0];
  if (!top) return { best: null, confidence: 0, status: "unknown" };
  if (catchAll) return { best: top.email, confidence: Math.min(0.6, 0.25 + top.prior), status: "catch_all" };
  if (candidates.every((c) => c.status === "invalid")) return { best: null, confidence: 0.05, status: "invalid" };
  return { best: top.email, confidence: Math.min(0.5, 0.15 + top.prior), status: "unknown" };
}
