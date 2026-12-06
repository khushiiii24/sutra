import { NextResponse } from "next/server";
import { ollamaStatus } from "@/lib/llm";
import { sendConfig } from "@/lib/mailer";

export const dynamic = "force-dynamic";

export async function GET() {
  const llm = await ollamaStatus();
  return NextResponse.json({ llm, send: sendConfig() });
}
