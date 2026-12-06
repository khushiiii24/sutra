import { NextResponse } from "next/server";
import { sendEmail } from "@/lib/mailer";

export const runtime = "nodejs";
export const maxDuration = 30;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(req: Request) {
  const b = await req.json();
  if (!EMAIL.test(b.senderEmail || "")) {
    return NextResponse.json({ error: "Add your own email in Background first — test sends go there." }, { status: 400 });
  }
  if (!b.subject?.trim() || !b.body?.trim()) {
    return NextResponse.json({ error: "Subject and body can't be empty." }, { status: 400 });
  }
  try {
    const r = await sendEmail({
      intendedTo: b.intendedTo || "unknown@example.com",
      senderName: b.senderName || "Sutra user",
      senderEmail: b.senderEmail,
      subject: b.subject,
      body: b.body,
      attachment: b.attachment,
    });
    return NextResponse.json(r);
  } catch (e) {
    return NextResponse.json({ error: `Send failed: ${(e as Error).message}` }, { status: 502 });
  }
}
