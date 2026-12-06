import { NextResponse } from "next/server";
import { verifyFounder } from "@/scripts/verify-lib.mjs";

export const runtime = "nodejs";
export const maxDuration = 30;

export async function POST(req: Request) {
  const { firstName, lastName, domain } = await req.json();
  if (!firstName || !domain || !/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(domain)) {
    return NextResponse.json({ error: "firstName and a valid domain are required" }, { status: 400 });
  }
  const smtp = process.env.ENABLE_SMTP_PROBE === "1";
  const r = await verifyFounder({ firstName, lastName, domain }, { smtp });
  return NextResponse.json({ ...r, checkedAt: new Date().toISOString(), smtpProbe: smtp });
}
