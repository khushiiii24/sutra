# Sutra: cold emails with a common thread

A cold-emailing tool for reaching founders of Indian startups, built for the Proofr founding-engineer assignment. It uses [Mapped](https://mpped.com) as a reference only.

Sutra reads your CV, ranks **81 founders across 39 hand-picked Indian startups** by what you genuinely have in common, and drafts a short email to each that **only says true things**. It runs on **open-source models via Ollama**, needs **no API keys**, and keeps your data **in your browser**.

| Step | Screen | What happens |
|---|---|---|
| 1 | **Background** | Upload a PDF CV (or paste text). Rules plus a local LLM pull out schools, companies, skills, interests and projects. You edit the "What Sutra read" panel. |
| 2 | **People** | Founders are ranked with an explainable score. Every point comes from a named reason (same school, both ex-Flipkart, fintech fit, CTO for engineers…). Click a row to open the profile. |
| — | **Profile** | Background, education, past companies, company facts, *why it's in the database*, sources, and email-finding results. |
| 3 | **Emails** | Drafts are written by the local model (or a grounded template). A **truth check** flags any name, school, company or number that isn't in either profile. Test sends go to *you* (safe mode). |
| 4 | **Tracker** | Kanban: Drafted → Sent → Replied → Call booked → Closed. Follow-up reminders, notes, a timeline and CSV export. |
| — | **Data & method** | The database with sources, the email-finding pipeline, the latest verification run, and a cost calculator. |

<p align="center">
  <img src="docs/screens/home.png" width="49%" alt="Home" />
  <img src="docs/screens/people.png" width="49%" alt="Ranked founders" />
  <img src="docs/screens/drafts.png" width="49%" alt="Draft with truth check" />
  <img src="docs/screens/profile.png" width="49%" alt="Founder profile" />
</p>

---

## Quick start (about 5 minutes)

**Requirements:** Node.js 20+ and, optionally, [Ollama](https://ollama.com/download) for AI drafting.

```bash
npm install
cp .env.example .env.local        # optional, defaults work
npm run dev                       # http://localhost:3000
```

Click **Try a sample profile** on the home page to see the whole flow in one click.

### Turn on the local AI (recommended)

```bash
# install Ollama from https://ollama.com/download, then:
ollama pull qwen2.5:7b            # ~4.7 GB, needs ~8 GB RAM
# lighter machines:  ollama pull qwen2.5:3b   and set OLLAMA_MODEL=qwen2.5:3b in .env.local
```

Keep Ollama running and refresh the app. The header pill changes from **Template mode** to **qwen2.5:7b**. CV reading and drafting then use the model, and each model draft is checked against both profiles before you see it.

### Test sends

Without configuration, sends go to **Ethereal**, a free fake inbox: you get a preview link and nothing reaches a real inbox. To receive test emails in your own Gmail, add `SMTP_*` values to `.env.local` (this needs a Gmail App Password). **Safe mode is always on:** every message goes to *your* address, whatever the "To" field says. (The brief forbids emailing real founders.)

### Find and verify founder emails

```bash
npm run find-emails                  # MX lookup + SMTP RCPT probe + catch-all test, all founders
node scripts/find-emails.mjs --no-smtp     # if outbound port 25 is blocked
node scripts/find-emails.mjs --limit 20    # a sample
# (on Windows PowerShell, call node directly like this: `npm run x -- --flag` may not pass flags through)
```

This writes `data/email_results.json` (read by the app) and `data/email_results.csv`. It never sends an email: the SMTP conversation stops at `RCPT TO`. **Latest run (all 81 founders): 45 verified, 36 on catch-all domains, 0 without a mail server.**

### Rebuild the startup database

```bash
npm run build-db                     # merges data/curated.json with the open yc-oss dataset
```

---

## How it works

```
 CV (PDF) ──► /api/extract ──► rules (gazetteers + regex)  ┐
                              └► Ollama JSON extraction ───┴► only facts found in the CV text survive ─► editable profile
                                                                                                          │
 data/curated.json + yc-oss ─► scripts/build-db.mjs ─► data/startups.json ─────────────────────────────────┤
                                                                                                          ▼
                                                              lib/match.ts: explainable scoring (runs in the browser)
                                                                                                          │
                                         Facts (shared overlaps + angles) ─► /api/draft ─► Ollama ─► truth check ─┐
                                                                         └► grounded template (fallback) ──────────┴► editor (live truth check)
                                                                                                          │
                                                       /api/send (safe mode → your inbox) ─► tracker (localStorage)
```

* **No server database.** Your profile, drafts and pipeline live in `localStorage`. The startup database is a JSON file in the repo.
* **Grounding at both ends.** Facts the model extracts must appear in the CV text, and facts in drafts must appear in the two profiles.
* **Graceful degradation.** With no model, the grounded template is used. With no DNS or port 25, you get pattern guesses with an honest status.

## Project structure

```
app/                 Next.js App Router pages + API routes
  onboard/ people/ drafts/ tracker/ method/
  api/extract  api/draft  api/send  api/verify-email  api/status
components/          UI kit, header, founder drawer
lib/
  taxonomy.ts        sectors, skill→sector signals, school/company aliases
  extract.ts         rule-based CV reader + LLM grounding filter
  match.ts           explainable ranking
  grounding.ts       facts builder + truth check
  templates.ts       grounded fallback drafts + follow-ups
  llm.ts             Ollama client (extraction + drafting prompts)
  email-core.mjs     email pattern generation (shared by app + CLI)
  mailer.ts          safe-mode sending (Ethereal / SMTP)
scripts/
  build-db.mjs       builds data/startups.json + YC India pool
  find-emails.mjs    batch founder email finder/verifier
  verify-lib.mjs     MX + SMTP RCPT + catch-all logic
data/
  curated.json       hand-curated companies + founders (with sources)
  startups.json      built database used by the app
  yc_india_pool.json 167 YC companies with an Indian location (expansion pool)
  email_results.*    latest email-finding run
```

## Deploy

Push to GitHub, then import the repo on [Vercel](https://vercel.com) (free tier). No environment variables are required. The hosted version can't reach a local Ollama, so it drafts with the grounded template. Everything else works.

## Stack

Next.js 15 · React 19 · TypeScript · Tailwind CSS 4 · Zustand · unpdf · Nodemailer · Ollama (Qwen 2.5) · lucide icons · Fraunces + Inter fonts. Everything is open source and there are no paid APIs.

---

## Submission note (database + founder emails)

> **Database:** 39 Indian startups and 81 founders, curated by hand. YC company basics (website, team size, hiring flag, batch) come from the open yc-oss dataset. Founder names were checked on each company's YC page or official site. Education and past companies come only from public bios and press coverage, and each record links its source. Companies were chosen for engineering depth, product quality, active hiring and founders worth learning from. 167 more YC India companies are imported as the next batch to curate.
>
> **Founder emails:** guess 6–9 address patterns ordered by how common they are at Indian startups (first@ dominates) → DNS MX lookup → SMTP RCPT probe without sending → catch-all test with a random address → corroborate catch-all or unknown addresses from public sources. **Run on all 81 founders: 45 verified (56%), 36 on catch-all domains (44%), 0 with no mail server.** Cost per 1,000 founders: about $5 doing it yourself (a VPS with port 25 open); about $8 for the hybrid route (paid verification only for the roughly 40% left unclear, at NeverBounce's $8 per 1,000 checks); about $25 with a fully paid finder (Hunter Starter: $49 for 2,000 credits). The real final check is the bounce rate on a small first batch.
