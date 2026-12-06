/**
 * Sending. Two transports, both free:
 *  - SMTP (e.g. your own Gmail with an app password) when SMTP_* env vars are set
 *  - Ethereal (nodemailer's fake inbox) otherwise — returns a preview link,
 *    nothing reaches a real inbox.
 *
 * SAFE MODE is on unless ALLOW_REAL_SEND=yes-i-am-sure: every message is
 * redirected to the sender's own address, whatever the "to" field says.
 * (The Proofr brief forbids emailing real founders during the assignment.)
 */
import nodemailer from "nodemailer";
import type { Transporter } from "nodemailer";

export function sendConfig() {
  const smtp = Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
  return {
    transport: smtp ? "smtp" : "ethereal",
    smtpHost: smtp ? process.env.SMTP_HOST : null,
    safeMode: process.env.ALLOW_REAL_SEND !== "yes-i-am-sure",
    dailyCap: Number(process.env.DAILY_SEND_CAP || 25),
  };
}

let ethereal: Promise<Transporter> | null = null;

async function transporter(): Promise<{ t: Transporter; kind: "smtp" | "ethereal"; from: string }> {
  const cfg = sendConfig();
  if (cfg.transport === "smtp") {
    const port = Number(process.env.SMTP_PORT || 465);
    return {
      kind: "smtp",
      from: process.env.SMTP_FROM || (process.env.SMTP_USER!.includes("@") ? process.env.SMTP_USER! : "sutra@localhost"),
      t: nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port,
        secure: port === 465,
        auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
      }),
    };
  }
  ethereal ??= nodemailer.createTestAccount().then((acc) =>
    nodemailer.createTransport({ host: acc.smtp.host, port: acc.smtp.port, secure: acc.smtp.secure, auth: { user: acc.user, pass: acc.pass } })
  );
  const t = await ethereal;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return { kind: "ethereal", t, from: (t.options as any).auth.user };
}

export interface SendInput {
  intendedTo: string;
  senderName: string;
  senderEmail: string;
  subject: string;
  body: string;
  attachment?: { filename: string; dataUrl: string };
}

export async function sendEmail(inp: SendInput) {
  const cfg = sendConfig();
  const { t, kind, from } = await transporter();
  const to = cfg.safeMode ? inp.senderEmail : inp.intendedTo;
  const subject = cfg.safeMode ? `[TEST · would go to ${inp.intendedTo}] ${inp.subject}` : inp.subject;
  const attachments = inp.attachment
    ? [{ filename: inp.attachment.filename, content: inp.attachment.dataUrl.split(",")[1], encoding: "base64" as const }]
    : undefined;
  const info = await t.sendMail({
    from: { name: inp.senderName, address: from },
    replyTo: inp.senderEmail,
    to,
    subject,
    text: inp.body,
    attachments,
  });
  const previewUrl = kind === "ethereal" ? nodemailer.getTestMessageUrl(info) || undefined : undefined;
  return { to, kind, safeMode: cfg.safeMode, messageId: info.messageId, previewUrl };
}
