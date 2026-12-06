import { NextResponse } from "next/server";
import type { Facts } from "@/lib/grounding";
import { truthCheck } from "@/lib/grounding";
import { llmDraft, ollamaStatus } from "@/lib/llm";
import type { Tone } from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 120;

/**
 * Body: { facts: Facts, tone: Tone, fallback: {subject, body} }
 * The client always sends a template fallback; we try the local LLM and only
 * return its draft if it passes the truth check (one retry with feedback).
 */
export async function POST(req: Request) {
  const { facts, tone = "warm", fallback, forceTemplate } = (await req.json()) as {
    facts: Facts;
    tone: Tone;
    fallback: { subject: string; body: string };
    forceTemplate?: boolean;
  };
  if (forceTemplate) return NextResponse.json({ ...fallback, method: "template" });

  const st = await ollamaStatus();
  if (!st.available) {
    return NextResponse.json({ ...fallback, method: "template", note: "No local model running — used the grounded template." });
  }
  let feedback: string | undefined;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const d = await llmDraft(facts, tone, st.model, feedback);
      const check = truthCheck(`${d.subject}\n${d.body}`, facts);
      if (check.ok) return NextResponse.json({ ...d, method: "llm", model: st.model, check });
      feedback = check.unknown.join(", ");
    } catch (e) {
      feedback = undefined;
      if (attempt === 1) {
        return NextResponse.json({ ...fallback, method: "template", note: `Model error: ${(e as Error).message.slice(0, 100)}` });
      }
    }
  }
  return NextResponse.json({
    ...fallback,
    method: "template",
    note: `The model's draft mentioned things not in either profile (${feedback}); used the grounded template instead.`,
  });
}
