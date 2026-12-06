#!/usr/bin/env node
/**
 * Builds data/startups.json from:
 *   1. data/curated.json  — hand-curated companies + founders (with sources)
 *   2. the open yc-oss dataset (https://github.com/yc-oss/api) — company basics
 *      (website, one-liner, team size, hiring flag, batch) for YC companies.
 *
 * Usage:
 *   node scripts/build-db.mjs                 # downloads yc-oss all.json
 *   node scripts/build-db.mjs ./all.json      # use a local copy
 *
 * Also writes data/yc_india_pool.json: every active/public YC company with an
 * Indian location — the "expansion pool" to curate founders from next.
 */
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const YC_URL = "https://raw.githubusercontent.com/yc-oss/api/main/companies/all.json";

async function loadYC(arg) {
  if (arg) return JSON.parse(await fs.readFile(arg, "utf8"));
  const res = await fetch(YC_URL);
  if (!res.ok) throw new Error(`yc-oss download failed: ${res.status}`);
  return res.json();
}

const slugify = (s) =>
  s.toLowerCase().normalize("NFKD").replace(/[^\w\s-]/g, "").trim().replace(/\s+/g, "-");

function domainOf(url) {
  try {
    const host = new URL(url).hostname.toLowerCase();
    return host.replace(/^www\./, "");
  } catch {
    return null;
  }
}

function cleanWebsite(url) {
  if (!url) return null;
  try {
    const u = new URL(url);
    return `${u.protocol}//${u.hostname}`;
  } catch {
    return url;
  }
}

function splitName(full) {
  const parts = full.trim().split(/\s+/);
  return { first: parts[0], last: parts.length > 1 ? parts[parts.length - 1] : "" };
}

const isIndia = (c) =>
  (c.all_locations || "").includes("India") || (c.regions || []).includes("India");

async function main() {
  const curated = JSON.parse(await fs.readFile(path.join(root, "data/curated.json"), "utf8"));
  const yc = await loadYC(process.argv[2]);
  const bySlug = new Map(yc.map((c) => [c.slug, c]));

  const companies = curated.companies.map((c) => {
    const y = c.yc ? bySlug.get(c.yc) : null;
    if (c.yc && !y) console.warn(`! yc slug not found: ${c.yc}`);
    const website = cleanWebsite(c.website || y?.website);
    return {
      id: c.id,
      name: c.name,
      website,
      domain: domainOf(website),
      oneLiner: c.oneLiner || y?.one_liner || "",
      description: (y?.long_description || "").replace(/\s+/g, " ").trim().slice(0, 600),
      sector: c.sector,
      tags: c.tags,
      city: c.city,
      founded: c.founded,
      stage: c.stage,
      teamSize: y?.team_size ?? null,
      hiring: y ? Boolean(y.isHiring) : null,
      ycBatch: y?.batch ?? null,
      ycUrl: y?.url ?? null,
      why: c.why,
      sources: c.sources,
    };
  });

  const companyIds = new Set(companies.map((c) => c.id));
  const founders = curated.founders.map((f) => {
    if (!companyIds.has(f.companyId)) throw new Error(`unknown companyId ${f.companyId}`);
    const company = companies.find((c) => c.id === f.companyId);
    const { first, last } = splitName(f.name);
    return {
      id: `${f.companyId}--${slugify(f.name)}`,
      companyId: f.companyId,
      name: f.name,
      firstName: first,
      lastName: last,
      role: f.role,
      education: f.education || [],
      past: f.past || [],
      interests: f.interests || [],
      hometown: f.hometown || null,
      bio: f.bio,
      sources: f.sources || company.sources,
    };
  });

  const pool = yc
    .filter((c) => ["Active", "Public"].includes(c.status) && isIndia(c))
    .map((c) => ({
      name: c.name,
      slug: c.slug,
      website: cleanWebsite(c.website),
      oneLiner: c.one_liner,
      teamSize: c.team_size,
      industry: c.industry,
      tags: c.tags,
      hiring: c.isHiring,
      batch: c.batch,
      status: c.status,
      location: c.all_locations,
      ycUrl: c.url,
      curated: companyIds.has(c.slug) || companies.some((x) => x.ycUrl === c.url),
    }));

  const out = {
    generatedAt: new Date().toISOString(),
    sources: ["data/curated.json", YC_URL],
    companies,
    founders,
  };
  await fs.writeFile(path.join(root, "data/startups.json"), JSON.stringify(out, null, 2));
  await fs.writeFile(path.join(root, "data/yc_india_pool.json"), JSON.stringify(pool, null, 1));
  const withEdu = founders.filter((f) => f.education.length).length;
  console.log(
    `✓ ${companies.length} companies, ${founders.length} founders (${withEdu} with education), ` +
      `${pool.length} YC India companies in the expansion pool`
  );
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
