/**
 * Local open-source LLM via Ollama (https://ollama.com). No API keys.
 * Default model: qwen2.5:7b-instruct (Apache-2.0). Override with OLLAMA_MODEL.
 * Server-only.
 */
import type { Facts } from "./grounding";
import type { Profile, Tone } from "./types";

export const OLLAMA_URL = (process.env.OLLAMA_URL || "http://127.0.0.1:11434").replace(/\/$/, "");
export const OLLAMA_MODEL = process.env.OLLAMA_MODEL || "qwen2.5:7b";

export async function ollamaStatus(): Promise<{ available: boolean; model: string; models: string[]; url: string }> {
  try {
    const r = await fetch(`${OLLAMA_URL}/api/tags`, { signal: AbortSignal.timeout(1500), cache: "no-store" });
    if (!r.ok) throw new Error(String(r.status));
    const j = (await r.json()) as { models?: { name: string }[] };
    const models = (j.models ?? []).map((m) => m.name);
    const has = models.some((m) => m === OLLAMA_MODEL || m.startsWith(OLLAMA_MODEL + ":") || m.split(":")[0] === OLLAMA_MODEL);
    const model = has ? OLLAMA_MODEL : models[0] ?? OLLAMA_MODEL;
    return { available: models.length > 0, model, models, url: OLLAMA_URL };
  } catch {
    return { available: false, model: OLLAMA_MODEL, models: [], url: OLLAMA_URL };
  }
}

async function chatJSON<T>(model: string, system: string, user: string, temperature = 0.4): Promise<T> {
  const r = await fetch(`${OLLAMA_URL}/api/chat`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    signal: AbortSignal.timeout(120_000),
    body: JSON.stringify({
      model,
      stream: false,
      format: "json",
      options: { temperature, num_ctx: 8192 },
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
    }),
  });
  if (!r.ok) throw new Error(`ollama ${r.status}: ${await r.text()}`);
  const j = (await r.json()) as { message?: { content?: string } };
  const raw = j.message?.content ?? "{}";
  return JSON.parse(raw.slice(raw.indexOf("{"), raw.lastIndexOf("}") + 1)) as T;
}

/* ---------------------------- CV extraction ---------------------------- */

const EXTRACT_SYSTEM = `You extract facts from a CV. Return ONLY JSON with this exact shape:
{"name":"","email":"","city":"","education":[{"school":"","degree":"","year":""}],"companies":[""],"skills":[""],"interests":[""],"projects":[{"name":"","description":""}],"links":[""]}
Rules:
- Copy facts exactly as written. Never guess or add anything not in the text.
- "companies": organisations the person worked or interned at (not schools, not clients).
- "skills": technical and professional skills, max 15, most important first.
- "interests": hobbies and non-work interests only.
- "projects": max 4, description under 20 words.
- Use "" or [] when a field is missing.`;

export async function llmExtract(text: string, model: string): Promise<Partial<Profile>> {
  const out = await chatJSON<Partial<Profile>>(model, EXTRACT_SYSTEM, `CV TEXT:\n"""\n${text.slice(0, 12000)}\n"""`, 0);
  return out;
}

/* ------------------------------ drafting ------------------------------ */

const TONE: Record<Tone, string> = {
  warm: "Warm and genuine, like a thoughtful student writing to someone they admire. 90–120 words.",
  concise: "Very short and direct. 50–70 words, 3 short paragraphs max.",
  bold: "Confident and specific; offer a small trial task to prove yourself. 90–120 words.",
};

const DRAFT_SYSTEM = `You write short cold emails from a student/early-career person to a startup founder in India.
Hard rules:
1. Use ONLY the facts in FACTS. Do not invent schools, companies, numbers, achievements, products, news or compliments.
2. Open with the strongest item in "overlaps" if there is one (a shared school, company, city or interest). If overlaps is empty, open with why this company specifically.
3. Mention at most two overlaps. One concrete line about what the sender has done (a project or company from FACTS).
4. One clear ask: a 15-minute chat about user.ask (use that exact phrase) at the company.
5. No flattery clichés ("I hope this finds you well", "huge fan", "passionate"), no emojis, no buzzwords, no placeholders like [Name].
6. Sign off with the sender's name only.
Return ONLY JSON: {"subject": "...", "body": "..."}. Subject under 8 words, lowercase-friendly, specific.`;

export async function llmDraft(facts: Facts, tone: Tone, model: string, feedback?: string): Promise<{ subject: string; body: string }> {
  const user = `TONE: ${TONE[tone]}
FACTS:
${JSON.stringify(facts, null, 1)}
${feedback ? `\nYour previous draft mentioned things that are NOT in FACTS: ${feedback}. Rewrite without them.` : ""}`;
  const out = await chatJSON<{ subject?: string; body?: string }>(model, DRAFT_SYSTEM, user, 0.6);
  if (!out.body || !out.subject) throw new Error("empty draft");
  return { subject: out.subject.trim(), body: out.body.trim().replace(/\n{3,}/g, "\n\n") };
}
