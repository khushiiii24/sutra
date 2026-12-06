# Sutra: methodology

*Proofr founding full-stack internship assignment. Copy this into a Google Doc, keep the headings in this order, and share it as "anyone with the link".*

---

## Approach

**The problem as I understood it.** Cold outreach works when the sender is specific and the receiver can see why the email was sent to *them*. Mapped does this for investment banking: it finds bankers, ranks them by what the user shares with them, and writes a personal first email. The brief asked for the same loop for **Indian startups**, built on **my own database**, with **open-source models and no API keys**, and without emailing real founders.

From the brief and from using Mapped, I wrote down four product truths to build around:

1. **Ranking is the product.** A list of 80 people is noise. A ranking where every position has a stated reason is useful.
2. **One false sentence kills a cold email.** If the email claims a shared college that isn't real, the sender looks careless or dishonest. Truthfulness had to be enforced in code, not just asked for in a prompt.
3. **The user must stay in control.** They review and edit every draft, and nothing sends automatically.
4. **It must cost almost nothing to run.** That ruled out hosted LLM APIs and paid data providers in the core loop.

**What I built.** Sutra has five screens that mirror Mapped's flow:

- **Background:** upload a CV. A rule-based reader plus a local LLM extract schools, companies, skills, interests and projects into an editable panel.
- **People:** 81 founders ranked by an explainable score, with reason chips on each row.
- **Profile:** the founder's background, the company, why it's in the database, sources, and the email-finding result.
- **Emails:** drafts written by Qwen 2.5 running locally, with a live truth check, three tones, and test send to self.
- **Tracker:** a kanban with follow-up reminders, notes, timeline and CSV export.

A sixth screen, **Data & method**, shows the database, the email pipeline and a cost calculator inside the product.

**From a minimal brief to a product.** I worked in this order:

1. Use Mapped end to end and write down each screen's job.
2. Design the data model: what facts about a founder make an overlap possible?
3. Build the database first, because the ranking can only be as good as the data.
4. Build the ranking and truth-check logic as pure functions with tests.
5. Build the UI.
6. Test the full flow in a real browser with a test CV, a stand-in model server and a local SMTP server.

## Data sourcing

**How I sourced the database.** It has two layers.

1. **The curated pool: 39 startups and 81 founders** (`data/curated.json`). I picked each company by hand, then:
   - For the **30 YC-backed companies**, company basics (website, one-liner, team size, hiring flag, batch, location) are merged automatically from the open **yc-oss dataset** (github.com/yc-oss/api). That project republishes YC's public directory index daily. I used the dataset rather than scraping YC's site.
   - **Founder names and titles** were checked on each company's YC page or official site.
   - **Education and past companies** were filled in only where a public source states them: YC founder bios, company About pages, university alumni pages, Wikipedia, and interviews in YourStory, Entrepreneur India and Business Standard. Every record keeps its source links, which are shown in the app. Where no source said where a founder studied, the field is **blank, not guessed**. That's why 42 of 81 founders have education and 47 have past companies.
   - Verification paid off. My memory was wrong several times: one hardware founder's name, one Rapido co-founder's college (IIT Bhubaneswar, not Kharagpur) and one Groww co-founder's college. Checking sources caught all of these.
2. **The expansion pool: 167 YC companies with an Indian location** (`data/yc_india_pool.json`), imported automatically. It's the queue for the next round of founder curation and is visible on the Data & method page.

`scripts/build-db.mjs` rebuilds everything reproducibly.

**How I chose the ones I'd want to work at.** As an early-career engineer, I scored companies on:

- **Engineering depth.** Is the hard part of the product technical? Examples: payments infrastructure, foundation models, developer tools, robotics.
- **Learning density.** Founders with strong builder track records (Postman, BrowserStack, Hasura), or small teams where an intern ships real work (Bolna, Rowboat, DrDroid).
- **Signs of momentum.** Hiring now (from the YC jobs flag), recent funding, or a product used at scale.
- **Variety.** Across fintech, AI, devtools, edtech, health, hardware, mobility and legal-tech, so the ranking has real choices to make.
- **Judgment calls.** I removed one well-known company because its founders were arrested in a fraud probe in 2026. It might still be a fine place to work, but I wouldn't put it in front of a user as a recommendation without that context.

Each company's reason is stored in the database and shown in its profile ("Why it's in the database").

## Email-finding method

**Finding.** For each founder:

1. **Domain:** taken from the company website in the database.
2. **Pattern generation:** 6–9 candidates (`first@`, `first.last@`, `firstlast@`, `flast@`, `firstl@` …), ordered by a prior of how common each pattern is for founders at small Indian startups. `first@domain` dominates. The priors only order the guesses; verification decides.
3. **Public corroboration** for anything unresolved: the company site, press releases, founder blogs, talks, and public commit metadata on GitHub. This is manual or semi-manual and only for the short list the user actually wants to contact.

**Verifying.** This is implemented in `scripts/verify-lib.mjs`, run by `npm run find-emails` and the "Check domain" button:

1. **MX lookup** (free DNS). No MX means the domain can't receive mail. The MX host also shows the provider (Google Workspace, Microsoft 365, Zoho).
2. **SMTP RCPT probe.** Connect to the MX on port 25, then send `HELO`, `MAIL FROM` and `RCPT TO` for each candidate. A 250 reply means the address is accepted; a 550 means it doesn't exist. The conversation ends with `QUIT`, and **no email is ever sent**.
3. **Catch-all detection.** Probe a random address on the same domain. If it's accepted, the server accepts everything, so results are labelled **catch-all** and never "verified".
4. **Confidence score and status:** `valid`, `catch_all`, `unknown`, `invalid`, `no_mx` or `unchecked`, plus a best guess with a confidence figure.
5. **The real test is the first send.** Send in small batches and drop any address that bounces.

**Honest caveats.**

- Outbound port 25 is blocked on many ISPs and most cloud hosts. My home connection allowed it; where it's blocked, live probing needs a small VPS, and without one the tool falls back to MX-checked pattern guesses with lower confidence.
- Many startups use Google Workspace, which often behaves like a catch-all, so a meaningful share of addresses will stay at "likely" rather than "verified".
- Probing must be gentle: one domain at a time, with delays and no repeats. Otherwise the probing IP gets blacklisted.
- **Results on the real sample (all 81 founders, run from my laptop):** every domain had a working mail server (no `no_mx`, no `invalid`). **45 of 81 addresses (56%) were verified:** the server accepted the address and rejected a random one, so it isn't a catch-all. **36 (44%) are on catch-all domains** (for example Postman, BrowserStack, Hasura, Clear), so they stay "likely", not "verified". Almost all are on Google Workspace. Most verified addresses were `first@domain`, matching the prior. The probe also found exceptions the prior alone would have missed: `neeraj.singh@groww.in` and `m.roshan@gosats.io`. The 44% unresolved share closely matches the 40% assumption in the cost model below.

**Cost per 1,000 founders** (prices checked in December 2026; there's an interactive calculator in the app):

| Route | How | Cost per 1,000 |
|---|---|---|
| **DIY** | patterns + MX + SMTP probe on a VPS with port 25 | **≈ $5** (one month of a small VPS); about 1–2 hours of compute |
| **Hybrid (recommended)** | DIY first; send only the ~40% left catch-all or unknown to a paid verifier (NeverBounce: $8 per 1,000 checks) | **≈ $8** |
| **Fully paid** | Hunter Starter: $49/month for 2,000 credits, 1 credit per email found, free when nothing is found | **≈ $25** |

## Matching and personalisation

**Matching.** Every founder gets a score from named reasons (`lib/match.ts`):

| Reason | Points |
|---|---|
| Same school (normalised: "IITB", "IIT-Bombay" and "Indian Institute of Technology, Bombay" all count as one) | +30 |
| Same IIT / NIT / IIIT / IIM network, different campus | +8 |
| Same past company (or the user has worked at the founder's startup) | +22 |
| Sector fit: sectors the user picked count fully; sectors implied by their skills and projects count partly | up to +20 |
| Their product copy mentions the user's skills (whole-word match) | up to +6 |
| Founder's role fits what the user wants (CTO for engineers, CEO/CPO for product, CEO/COO for growth) | +8 |
| Same city / same hometown | +6 / +8 |
| Shared interests | up to +10 |
| Hiring now / the user's preferred stage | +5 / +4 |

Displayed score = `100 × (1 − e^(−points/45))`. A single strong tie lands mid-table, several ties rise to the top, and scores never jump straight to 100. The weights are deliberately simple and visible so a user can understand and trust the order. Learning them from reply data is the obvious next step.

**Keeping each email true.** Truthfulness is enforced in code at three points:

1. **Only shared facts can be used.** The writer receives a small `Facts` object: the user's facts, the founder's facts, the company record, and the overlaps as plain sentences. Reasons that are only about ranking (sector fit, hiring) are passed as "angles" and never framed as shared background.
2. **Truth check after generation.** Every proper noun, acronym and number in the draft must appear in the facts. If the model invents something ("loved your Stanford talk", "grew revenue 40%"), the draft is rejected and the model retries once with the offending items named. If it fails again, Sutra uses the **grounded template**, which builds sentences only from facts and so always passes. In testing, all 243 template drafts (81 founders × 3 tones) passed.
3. **Live check while editing.** The same check runs in the browser as the user types. Anything unverifiable is flagged in red next to the word count, and sending requires an extra click to confirm.

The same principle applies to CV extraction: anything the LLM extracts must appear in the CV text, or it's dropped.

**Personal, not templated.** Each draft opens with the strongest true overlap: shared school, shared company, same hometown or city, or a shared interest. Next comes one concrete line about something the user built, then why this company in particular, then one clear, small ask: a 15-minute chat about a specific role, with the offer of a trial task. Prompts ban the usual cold-email filler ("hope this finds you well", "huge fan", "passionate").

## Tools and AI used

- **Product model: Qwen 2.5 7B Instruct** (Apache-2.0) via **Ollama**, running locally. It's used for CV extraction in JSON mode at temperature 0, and for drafting at temperature 0.6 with a JSON `{subject, body}` output. A 3B variant works on low-RAM machines. Any Ollama model can be swapped in with `OLLAMA_MODEL`.
- **No hosted LLM APIs and no API keys** anywhere in the product.
- **Free and open tools:**
  - yc-oss dataset (company basics)
  - unpdf (PDF text)
  - Nodemailer with Ethereal (fake inbox for test sends)
  - Node's `dns` and `net` (MX lookup and SMTP probing)
  - Next.js, Tailwind, Zustand, lucide icons
  - Fraunces, Inter and JetBrains Mono fonts
- **AI coding assistance:** I used an AI coding assistant (Claude) as a pair programmer for scaffolding, UI and test scripts, and to speed up looking up and cross-checking founder sources. I reviewed the data and logic, made the product decisions, and can walk through every file.

## Tech stack and architecture

- **Next.js 15 (App Router) + React 19 + TypeScript.** One codebase for UI and API routes, and free to host on Vercel.
- **API routes:**
  - `/api/extract`: PDF → text → rules + LLM → grounded profile
  - `/api/draft`: LLM draft → truth check → retry or template fallback
  - `/api/send`: safe-mode sending
  - `/api/verify-email`: MX and optional SMTP check
  - `/api/status`: is a local model running?
- **Ranking runs in the browser** (`lib/match.ts`). It's instant, transparent and needs no server.
- **State:** Zustand persisted to `localStorage`. There's no user database to run, secure or pay for, and CVs never sit on a server. The trade-off is no multi-device sync.
- **Data:** static JSON in the repo, built by a script, so it can be reviewed and diffed in pull requests.
- **Shared code:** email pattern and verification logic is plain ESM, used by both the app and the CLI.
- **Design:** a custom design system (cream paper, peacock teal, marigold and vermilion, after Indian textile dyes) with a "thread" motif. Score bars are threads with knots, and every reason chip is colour-coded by type: school, company, sector, place.

```
CV ─► extract (rules + LLM, grounded to CV) ─► profile (browser)
                                                   │
curated.json + yc-oss ─► build-db ─► startups.json ┤
                                                   ▼
                             explainable ranking (browser)
                                                   ▼
               Facts ─► LLM draft ─► truth check ─► editor ─► safe send ─► tracker
                    └► grounded template (fallback) ┘
```

## Costs

**To run it today:** **₹0.**

- The model runs on the user's machine.
- Hosting is Vercel's free tier.
- There's no database or paid API.
- Test emails go to Ethereal or the user's own Gmail.

**At scale** (say 10,000 users, each drafting 20 emails a month):

- **LLM:** a draft is about 700 input tokens plus 200 output tokens. 200,000 drafts a month is about 180M tokens. On a hosted open-weights 7–8B endpoint at well under $1 per million tokens, that's roughly **$20–100 a month**. Alternatively, a single rented GPU running vLLM would handle it.
- **Email finding:** cache verified founder emails once, centrally. With a shared database of 5,000 founders, the hybrid cost is about $40 one-off plus re-verification every quarter. Costs scale with *founders*, not *users*.
- **Sending:** from the user's own Gmail or Outlook through OAuth, as Mapped does, so there's no email-provider bill and deliverability is better.
- **Hosting and database:** Postgres plus auth once there's sync, about $25–50 a month at this size.

## Limitations and trade-offs

- **A small database (39 companies) by design.** The brief valued a working approach on a real sample over size. Curation, not collection, is the bottleneck: a founder record is only useful if its overlaps are true.
- **Education is missing for about half of founders.** I left it blank instead of guessing. Hometowns and interests are rarely public, so those ties seldom fire.
- **Catch-all domains stay unconfirmed.** 36 of 81 addresses sit on catch-all domains. SMTP can't confirm them, so they need public corroboration or a paid verifier, and the first real send is the final test.
- **The hosted demo uses templates.** A static host can't reach a local Ollama. AI drafting needs `npm run dev` with Ollama running. I chose this over a paid hosted LLM to keep the build frugal and key-free.
- **Rule-based CV reading** misses unusual layouts, so the editable panel is the safety net. Scanned PDFs need pasted text (no OCR yet).
- **No inbox integration.** Replies are logged manually and there's no Gmail OAuth sending yet. Safe mode stays on by design for the assignment.
- **Fixed weights:** the ranking weights are hand-set, not learned.
- **Cut for time:** OCR, Gmail OAuth, a "schedule send" window, and multi-user accounts.

## Beyond the product (brownie points)

**What I'd add beyond Mapped:**

1. **Warm-path finder.** Before suggesting a cold email, check whether the user has a warm route: a senior from their college at that startup, or a mutual from a past internship. Suggest asking for an intro first, because warm intros convert far better.
2. **Reason to write now.** Pull fresh, verifiable hooks (a new job post, a funding round, a launch or a founder's recent talk) as dated facts with a link. The truth check then has something real to stand on, and the email gets a timely first line.
3. **Role and job matching.** Match against open roles (YC jobs and careers pages) and write to the founder closest to that role. "You're hiring a founding ML engineer" beats "any openings?".
4. **Proof-of-work attachments.** Let the user attach one relevant project, with a one-line demo link, picked per company by sector fit.
5. **Learning from replies.** Log outcomes and learn the ranking weights and opening-line styles per sector and per founder type. Even 200 labelled outcomes would beat hand-set weights.
6. **Two-sided version for Proofr.** Founders opt in to receive *high-signal* intros, filtered by Sutra's truth-checked fit score, instead of cold spam. That turns a cold-email tool into a hiring channel, which fits Proofr's community-led hiring model.

**How I'd engineer it to scale:**

- **Data:** move the founder database to Postgres with provenance per fact (source URL, date, confidence). Re-verify on a schedule, and let founders claim and correct their own profiles.
- **Ingestion:** connectors for YC, company sites and public filings (Ministry of Corporate Affairs director data), feeding a human review queue so every fact still has a source.
- **Inference:** a vLLM server running an open model, a batch queue for drafting, and a per-user cache of facts → draft. Truth check and template fallback stay as hard guards.
- **Email:** a central verified-email cache, send through the user's own mailbox via OAuth, warm-up and daily caps, and bounce and complaint feedback that removes bad addresses.
- **Trust and compliance:** opt-out links, honoured opt-outs across all users, rate limits, and India's DPDP Act requirements for personal data (purpose limitation, deletion on request).

**How I'd shape its direction as the product owner.** Optimise for **replies per email sent**, not emails sent. The product should make users send *fewer, better* emails, and founders should come to see a Sutra email as a signal of quality. Every feature gets judged by whether it raises reply rate without raising volume. That's also Proofr's edge: a community where both sides trust that an introduction means something.

---

*Hours spent: ___ · Hosted link: https://sutra-cold-emailing.vercel.app/ · Repo: https://github.com/khushiiii24/sutra*
