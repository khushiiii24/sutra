<div align="center">

<img src="app/icon.svg" width="72" alt="Sutra logo" />

# sutra

### Cold emails with a common thread.

Sutra reads your CV, ranks founders of Indian startups by what you **genuinely share**,<br/>
and drafts a short email to each one that **only says true things**.

**Open-source models · no API keys · your data stays in your browser · ₹0 to run**

<br/>

[![Live demo](https://img.shields.io/badge/▶_Live_demo-sutra--cold--emailing.vercel.app-0f5a55?style=for-the-badge)](https://sutra-cold-emailing.vercel.app/)

![Next.js](https://img.shields.io/badge/Next.js_15-000?logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React_19-20232a?logo=react&logoColor=61dafb)
![TypeScript](https://img.shields.io/badge/TypeScript-3178c6?logo=typescript&logoColor=white)
![Tailwind](https://img.shields.io/badge/Tailwind_4-0b1120?logo=tailwindcss&logoColor=38bdf8)
![Ollama](https://img.shields.io/badge/Ollama-Qwen_2.5-e4a033)
![No API keys](https://img.shields.io/badge/API_keys-none-cf5530)

<br/>

<img src="docs/screens/home.png" width="92%" alt="Sutra home page" />

</div>

---

## Contents

- [Why Sutra](#-why-sutra)
- [Try it in 30 seconds](#-try-it-in-30-seconds)
- [The flow](#-the-flow)
- [What makes it different](#-what-makes-it-different)
- [The database](#-the-database)
- [Finding founder emails](#-finding-founder-emails)
- [How ranking works](#-how-ranking-works)
- [How emails stay true](#-how-emails-stay-true)
- [Architecture](#-architecture)
- [Run it locally](#-run-it-locally)
- [Project structure](#-project-structure)
- [Limitations and roadmap](#-limitations-and-roadmap)

---

## 💡 Why Sutra

Most cold emails fail for one of two reasons: they're **generic** ("Dear Sir, I am very passionate…"), or they're **wrong** (a made-up compliment, a shared college that isn't shared). Founders can spot both in a second.

Sutra (Sanskrit for *thread*) fixes both:

| Problem | What Sutra does |
|---|---|
| "Who should I even write to?" | Ranks **81 founders at 39 Indian startups** against *your* CV, and shows every reason |
| "What do I say?" | Opens with the strongest **real** overlap: same college, same past company, same city |
| "AI emails make things up" | A **truth check** blocks any name, school, company or number not found in either profile |
| "I'll spam people by accident" | **Safe mode**: every send goes to *your* inbox, with a daily cap and one polite follow-up |
| "These tools cost money" | **Local open-source model** via Ollama, free email verification, no paid APIs |

Built for the **Proofr founding full-stack internship assignment**, with [Mapped](https://mpped.com) as a reference only.

---

## ⚡ Try it in 30 seconds

1. Open **[sutra-cold-emailing.vercel.app](https://sutra-cold-emailing.vercel.app/)**.
2. Click **✨ Try a sample profile**.
3. Click any founder to see *why* they rank there.
4. Click **Write the email**, then **Write draft**, and watch the truth check.

> The hosted demo can't reach a model on your laptop, so it drafts with the **grounded template** (still 100% fact-checked). Run it locally with Ollama to see AI-written drafts.

---

## 🧭 The flow

<table>
<tr>
<td width="50%" valign="top">

### 1 · Background
Upload a PDF CV. A rule-based reader plus a local LLM extract your **schools, companies, skills, interests and projects** into an editable *"What Sutra read"* panel. Anything the model "reads" that isn't actually in your CV is thrown away.

</td>
<td width="50%" valign="top">

### 2 · People
Founders are ranked with an **explainable score**. Each row shows reason chips (*IIT Kharagpur*, *Both ex-Flipkart*, *Fintech*, *CTO*) with filters for sector, city, hiring and shared background.

</td>
</tr>
<tr>
<td><img src="docs/screens/people.png" alt="Ranked founders" /></td>
<td><img src="docs/screens/profile.png" alt="Founder profile" /></td>
</tr>
<tr>
<td width="50%" valign="top">

### 3 · Emails
Drafts are written by **Qwen 2.5 running locally**, in three tones (warm, concise, bold). The truth check re-runs **as you type**, and your CV can be attached. Test sends go to *you*.

</td>
<td width="50%" valign="top">

### 4 · Tracker
A kanban from **Drafted** to **Sent**, **Replied**, **Call booked** and **Closed**, with follow-up reminders after 4 days, notes, a timeline, reply-rate stats and CSV export.

</td>
</tr>
<tr>
<td colspan="2"><img src="docs/screens/drafts.png" alt="Draft editor with truth check flagging an invented fact" /></td>
</tr>
</table>

<sub>☝️ The truth check catching an invented line ("led the ML team at Google DeepMind") that isn't in either profile.</sub>

There's also a **Data & method** page with the full database and its sources, the email-finding pipeline, the latest verification run, and an interactive cost calculator.

---

## ✨ What makes it different

- 🧵 **Explainable ranking.** Every point a founder earns comes from a named reason you can see.
- ✅ **Truth check in code, not just in the prompt.** Drafts are verified after generation, retried once with feedback, and replaced by a grounded template if the model still invents things.
- 📄 **Grounded CV reading.** LLM-extracted facts must appear in the CV text, or they're dropped.
- 🔍 **Real email verification.** MX lookup, SMTP probe and catch-all detection. **45 of 81 founder addresses verified** on the first run.
- 🛡️ **Safe by default.** Safe mode, a daily send cap, and no auto-send.
- 🔒 **Private.** No user database: your CV, drafts and pipeline live in `localStorage`.
- 💸 **Free.** Ollama, open data, free tools. Hosting fits in Vercel's free tier.
- 🎨 **Its own design system.** Cream paper, peacock teal, marigold and vermilion, inspired by Indian textile dyes. Match scores are drawn as knotted threads.

---

## 🗂 The database

| | |
|---|---|
| **39** startups | hand-picked across fintech, AI, devtools, edtech, health, hardware, mobility, legal-tech |
| **81** founders | names checked on YC pages and official sites |
| **42** with education · **47** with past companies | **only** from public bios and press, each linked to its source; blank means "not found", never guessed |
| **167** YC India companies | auto-imported expansion pool, the next batch to curate |

**How companies were chosen:** engineering depth, learning density, momentum (hiring now, recent funding, real scale) and variety. Each company's reason is stored in the data and shown in the app. One well-known company was **removed** after its founders were arrested in 2026.

**Sources:** the open [yc-oss dataset](https://github.com/yc-oss/api) (company basics), YC founder pages, company sites, Wikipedia, university alumni pages, YourStory, Entrepreneur India, Business Standard. Rebuild it with `npm run build-db`.

---

## 📬 Finding founder emails

```
domain ──► 6–9 address patterns ──► MX lookup ──► SMTP RCPT probe ──► catch-all test ──► best guess + confidence
           (first@ … ranked by       (free DNS)    (stops before any    (random address)
            how common at Indian                    email is sent)
            startups)
```

### Results on the real sample (all 81 founders)

| Status | Count | Meaning |
|---|---:|---|
| ✅ **Verified** | **45 (56%)** | The server accepted the address *and* rejected a random one |
| 🟡 **Catch-all** | **36 (44%)** | The server accepts everything, so it's labelled "likely", never "verified" |
| ❌ No mail server / rejected | **0** | Every domain was valid |

Most verified addresses were `first@domain`. The probe also found exceptions a guess would have missed: `neeraj.singh@…` and `m.roshan@…`.

### Cost per 1,000 founders

| Route | How | Cost |
|---|---|---:|
| **DIY** | patterns + MX + SMTP on a small VPS with port 25 open | **≈ $5** |
| **Hybrid** ⭐ | DIY first, paid verifier only for the ~40% left unclear (NeverBounce: $8 per 1,000) | **≈ $8** |
| **Fully paid** | Hunter Starter: $49 for 2,000 credits | **≈ $25** |

> **Safety:** probing is gentle (one domain at a time, with delays), no email is ever sent, and the final real-world check is the bounce rate on a small first batch.

---

## 🧮 How ranking works

| Reason | Points |
|---|---:|
| Same school (aliases normalised: *IITB = IIT-Bombay = Indian Institute of Technology, Bombay*) | **+30** |
| Same past company, or you've worked at their startup | **+22** |
| Sector fit: spaces you picked, or that your skills imply | up to **+20** |
| Shared interests | up to **+10** |
| Same IIT / NIT / IIIT / IIM network, different campus | **+8** |
| Founder's role fits your goal (e.g. **CTO** for engineers) | **+8** |
| Same hometown / same city | **+8 / +6** |
| Their product uses your skills | up to **+6** |
| Hiring now / your preferred stage | **+5 / +4** |

Displayed score = `100 × (1 − e^(−points / 45))`. One strong tie lands mid-table; several ties rise to the top.

---

## 🛡 How emails stay true

```mermaid
flowchart LR
    A[Your profile] --> F[Facts<br/>shared overlaps + angles]
    B[Founder + company] --> F
    F --> L[Local LLM draft]
    L --> T{"Truth check:<br/>every name, school,<br/>company and number<br/>in the facts?"}
    T -- yes --> E[Editor]
    T -- no --> R[Retry once with<br/>the bad items named]
    R --> T2{"Pass?"}
    T2 -- yes --> E
    T2 -- no --> G[Grounded template<br/>built only from facts]
    G --> E
    E --> C[Live truth check<br/>while you type]
    C --> S[Safe send → your inbox]
```

All **243** template drafts (81 founders × 3 tones) pass the truth check.

---

## 🏗 Architecture

```mermaid
flowchart TB
    subgraph B["Browser"]
        P["Profile · drafts · pipeline<br/>(localStorage)"]
        M["Ranking engine<br/>lib/match.ts"]
    end
    subgraph API["Next.js API routes"]
        X["/api/extract<br/>PDF → rules + LLM → grounded"]
        D["/api/draft<br/>LLM → truth check → fallback"]
        S["/api/send<br/>safe mode"]
        V["/api/verify-email<br/>MX + SMTP"]
    end
    O[("Ollama<br/>Qwen 2.5 7B")]
    DB[("data/startups.json<br/>curated + yc-oss")]
    DB --> M
    P <--> M
    P --> X
    P --> D
    P --> S
    P --> V
    X <--> O
    D <--> O
```

| Layer | Choice | Why |
|---|---|---|
| Framework | Next.js 15 (App Router), React 19, TypeScript | One codebase for UI and API; free hosting |
| Styling | Tailwind CSS 4, custom tokens, Fraunces + Inter | Distinctive, consistent design |
| State | Zustand + `localStorage` | No user database to run or secure |
| AI | Ollama + **Qwen 2.5 7B** (Apache-2.0) | Open source, local, no keys |
| PDF | unpdf | Works in Node and on serverless |
| Email | Nodemailer + Ethereal / SMTP; Node `dns` + `net` | Free sending and verification |

---

## 🚀 Run it locally

**Requirements:** Node.js 20+, and optionally [Ollama](https://ollama.com/download) for AI drafting.

```bash
git clone https://github.com/khushiiii24/sutra.git
cd sutra
npm install
npm run dev                     # → http://localhost:3000
```

**Turn on the local AI:**

```bash
ollama pull qwen2.5:7b          # ~4.7 GB, about 8 GB RAM
# lighter machines: ollama pull qwen2.5:3b  and set OLLAMA_MODEL=qwen2.5:3b
```

Refresh the app. The header pill changes from **Template mode** to **qwen2.5:7b**.

### Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Start the app |
| `npm run build-db` | Rebuild `data/startups.json` from `data/curated.json` + yc-oss |
| `node scripts/find-emails.mjs` | Find and verify founder emails → `data/email_results.json` / `.csv` |
| `node scripts/find-emails.mjs --no-smtp` | MX + patterns only (if port 25 is blocked) |
| `node scripts/find-emails.mjs --limit 20` | Run on a sample |

### Environment (all optional; copy `.env.example` to `.env.local`)

| Variable | Default | Purpose |
|---|---|---|
| `OLLAMA_URL` | `http://127.0.0.1:11434` | Where Ollama runs |
| `OLLAMA_MODEL` | `qwen2.5:7b` | Any Ollama model |
| `SMTP_HOST` / `SMTP_PORT` / `SMTP_USER` / `SMTP_PASS` | — | Receive test sends in your own Gmail (App Password). Without these, sends go to Ethereal |
| `DAILY_SEND_CAP` | `25` | Daily send limit |
| `ENABLE_SMTP_PROBE` | off | Live SMTP probing from the in-app *Check domain* button |

> 🛡️ **Safe mode is always on.** Every email goes to *your* address. Never commit `.env.local`.

### Deploy

Import the repo on **[Vercel](https://vercel.com)**. No configuration needed.

---

## 📁 Project structure

```
app/
├─ page.tsx                 landing
├─ onboard/                 1 · background (CV upload + questions)
├─ people/                  2 · ranked founders
├─ drafts/                  3 · editor, truth check, send
├─ tracker/                 4 · kanban pipeline
├─ method/                  data, email pipeline, cost calculator
└─ api/  extract · draft · send · verify-email · status
components/                 UI kit, header, founder drawer
lib/
├─ match.ts                 explainable ranking
├─ grounding.ts             facts + truth check
├─ extract.ts               CV reader + LLM grounding filter
├─ templates.ts             grounded fallback drafts + follow-ups
├─ llm.ts                   Ollama prompts (extraction + drafting)
├─ taxonomy.ts              sectors, skill signals, school/company aliases
├─ email-core.mjs           email pattern generation (shared with CLI)
└─ mailer.ts                safe-mode sending
scripts/
├─ build-db.mjs             builds the database
├─ find-emails.mjs          batch email finder / verifier
└─ verify-lib.mjs           MX + SMTP RCPT + catch-all logic
data/
├─ curated.json             hand-curated companies + founders (with sources)
├─ startups.json            built database used by the app
├─ yc_india_pool.json       167-company expansion pool
└─ email_results.json/.csv  latest verification run
```

---

## 🧱 Limitations and roadmap

**Known limitations**
- 39 companies is a curated sample, not a market map.
- Education is missing for about half of founders, because it was never guessed.
- The hosted demo uses templates (it can't reach a local model).
- There's no OCR for scanned CVs, and reply tracking is manual.

**Next up**
- [ ] 🤝 **Warm-path finder:** suggest asking a mutual for an intro before writing cold
- [ ] 📰 **Reason to write now:** dated, sourced hooks (funding, launches, job posts)
- [ ] 💼 **Role matching:** match open roles and write to the founder closest to the role
- [ ] 📈 **Learn from replies:** tune ranking weights from real outcomes
- [ ] ✉️ **Gmail / Outlook OAuth** sending with send windows
- [ ] 🔁 **Two-sided intros for Proofr:** founders opt in to high-signal outreach

---

<div align="center">

**Methodology:** see [`METHODOLOGY.md`](METHODOLOGY.md) · **Live:** [sutra-cold-emailing.vercel.app](https://sutra-cold-emailing.vercel.app/)

<sub>Built by <a href="https://github.com/khushiiii24">@khushiiii24</a> for the Proofr founding full-stack internship assignment · open-source models via Ollama · no API keys</sub>

</div>
