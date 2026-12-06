#!/usr/bin/env node
/**
 * Founder email finder + verifier (free, open-source, no API keys).
 *
 *   npm run find-emails                 # all founders, MX + SMTP probe
 *   npm run find-emails -- --no-smtp    # MX + patterns only (port 25 blocked)
 *   npm run find-emails -- --offline    # patterns only, no network
 *   npm run find-emails -- --limit 20   # a sample
 *
 * Writes data/email_results.json (read by the app) and data/email_results.csv.
 * Never sends an email: SMTP conversations stop at RCPT TO.
 */
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { emailCandidates } from "../lib/email-core.mjs";
import { verifyFounder } from "./verify-lib.mjs";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const flag = (f) => args.includes(f);
const limitIdx = args.indexOf("--limit");
const limit = limitIdx >= 0 ? Number(args[limitIdx + 1]) : Infinity;
const offline = flag("--offline");
const smtp = !flag("--no-smtp") && !offline;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const db = JSON.parse(await fs.readFile(path.join(root, "data/startups.json"), "utf8"));
const companyById = new Map(db.companies.map((c) => [c.id, c]));
const founders = db.founders.slice(0, limit);

const results = {};
const mxCache = new Map();
let i = 0;
for (const f of founders) {
  i++;
  const c = companyById.get(f.companyId);
  const base = { founderId: f.id, domain: c.domain };
  if (offline) {
    const candidates = emailCandidates(f.firstName, f.lastName, c.domain).map((x) => ({ ...x, status: "unchecked" }));
    results[f.id] = { ...base, mx: [], catchAll: null, best: candidates[0]?.email ?? null, confidence: candidates[0] ? Math.min(0.45, 0.1 + candidates[0].prior) : 0, status: "unchecked", candidates, method: "patterns (offline)" };
    continue;
  }
  process.stdout.write(`[${i}/${founders.length}] ${f.name} @ ${c.domain} … `);
  const r = await verifyFounder({ firstName: f.firstName, lastName: f.lastName, domain: c.domain }, { smtp });
  results[f.id] = { ...base, ...r, checkedAt: new Date().toISOString() };
  console.log(`${r.status}${r.best ? " → " + r.best : ""} (${r.method}${r.provider ? ", " + r.provider : ""})`);
  if (!mxCache.has(c.domain)) {
    mxCache.set(c.domain, true);
    await sleep(smtp ? 1500 : 150); // be gentle with mail servers
  }
}

const summary = {};
for (const r of Object.values(results)) summary[r.status] = (summary[r.status] || 0) + 1;
const out = {
  generatedAt: new Date().toISOString(),
  mode: offline ? "offline" : smtp ? "mx+smtp" : "mx",
  note: offline
    ? "Pattern guesses only. Run `npm run find-emails` on a machine with DNS (and ideally outbound port 25) to verify."
    : undefined,
  summary,
  results,
};
await fs.writeFile(path.join(root, "data/email_results.json"), JSON.stringify(out, null, 1));

const csv = [
  "founder,company,domain,best_guess,status,confidence,mx_provider,catch_all,method",
  ...founders.map((f) => {
    const r = results[f.id];
    const c = companyById.get(f.companyId);
    return [f.name, c.name, r.domain, r.best ?? "", r.status, r.confidence, r.provider ?? "", r.catchAll ?? "", r.method]
      .map((v) => `"${String(v).replace(/"/g, '""')}"`)
      .join(",");
  }),
].join("\n");
await fs.writeFile(path.join(root, "data/email_results.csv"), csv);
console.log("\nSummary:", summary);
console.log("Wrote data/email_results.json and data/email_results.csv");
