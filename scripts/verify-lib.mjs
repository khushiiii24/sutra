/**
 * Node-only email verification: DNS MX lookup + SMTP RCPT probe + catch-all test.
 * No paid APIs. Nothing is ever sent: the conversation stops after RCPT TO and
 * ends with QUIT.
 *
 * Caveats (documented in METHODOLOGY.md):
 *  - Outbound port 25 is blocked on most home ISPs and cloud hosts. When it is,
 *    probes return "unknown" and you fall back to MX + pattern priors.
 *  - Google Workspace / Microsoft 365 often accept any RCPT (catch-all) or
 *    defer, so "catch_all" is common and is reported honestly.
 *  - Probe gently (one domain at a time, delays) to avoid getting your IP listed.
 */
import dns from "node:dns/promises";
import net from "node:net";
import { emailCandidates, pickBest } from "../lib/email-core.mjs";

const DOH = "https://cloudflare-dns.com/dns-query";

let dnsWorks = null; // cached: can this machine resolve anything at all?
async function canResolve() {
  if (dnsWorks !== null) return dnsWorks;
  try {
    await dns.resolveMx("gmail.com");
    dnsWorks = true;
  } catch {
    try {
      const r = await fetch(`${DOH}?name=gmail.com&type=MX`, { headers: { accept: "application/dns-json" }, signal: AbortSignal.timeout(5000) });
      dnsWorks = r.ok;
    } catch {
      dnsWorks = false;
    }
  }
  return dnsWorks;
}

/** @returns {Promise<string[]|null>} MX hosts, [] if the domain has none, null if we can't tell */
export async function lookupMx(domain) {
  if (!(await canResolve())) return null;
  try {
    const recs = await dns.resolveMx(domain);
    return recs.sort((a, b) => a.priority - b.priority).map((r) => r.exchange.toLowerCase());
  } catch (e) {
    // Fallback: DNS-over-HTTPS (useful behind restrictive resolvers)
    try {
      const r = await fetch(`${DOH}?name=${encodeURIComponent(domain)}&type=MX`, {
        headers: { accept: "application/dns-json" },
        signal: AbortSignal.timeout(6000),
      });
      const j = await r.json();
      return (j.Answer || [])
        .filter((a) => a.type === 15)
        .map((a) => a.data.split(" "))
        .sort((a, b) => Number(a[0]) - Number(b[0]))
        .map((a) => a[1].replace(/\.$/, "").toLowerCase());
    } catch {
      return e.code === "ENOTFOUND" || e.code === "ENODATA" ? [] : null; // null = couldn't tell
    }
  }
}

export function mxProvider(mx = []) {
  const s = mx.join(" ");
  if (/google|googlemail/.test(s)) return "Google Workspace";
  if (/outlook|protection\.outlook|microsoft/.test(s)) return "Microsoft 365";
  if (/zoho/.test(s)) return "Zoho Mail";
  if (/secureserver|godaddy/.test(s)) return "GoDaddy";
  if (/mimecast|pphosted|proofpoint|barracuda/.test(s)) return "Security gateway";
  return mx.length ? "Other" : "None";
}

/**
 * Talk SMTP to `host` and ask whether each address would be accepted.
 * @returns {Promise<Record<string, "valid"|"invalid"|"unknown">>}
 */
export function smtpProbe(host, emails, { from = "verify@example.com", helo = "sutra.local", timeout = 9000, port = 25 } = {}) {
  return new Promise((resolve) => {
    const results = Object.fromEntries(emails.map((e) => [e, "unknown"]));
    const queue = [`HELO ${helo}`, `MAIL FROM:<${from}>`, ...emails.map((e) => `RCPT TO:<${e}>`), "QUIT"];
    let step = -1;
    let buf = "";
    const sock = net.createConnection({ host, port });
    const done = () => {
      sock.destroy();
      resolve(results);
    };
    sock.setTimeout(timeout, done);
    sock.on("error", done);
    sock.on("close", () => resolve(results));
    sock.on("data", (d) => {
      buf += d.toString();
      // wait for a complete reply (last line "NNN " not "NNN-")
      const lines = buf.split(/\r?\n/).filter(Boolean);
      const last = lines[lines.length - 1] || "";
      if (!/^\d{3} /.test(last)) return;
      const code = Number(last.slice(0, 3));
      buf = "";
      if (step >= 2 && step < 2 + emails.length) {
        const email = emails[step - 2];
        results[email] = code >= 200 && code < 300 ? "valid" : code >= 500 ? "invalid" : "unknown";
      } else if (step >= 0 && step < 2 && code >= 400) {
        return done(); // server refused HELO/MAIL FROM — can't tell anything
      }
      step++;
      if (step < queue.length) sock.write(queue[step] + "\r\n");
      else done();
    });
  });
}

/**
 * Full pipeline for one founder.
 * @param {{firstName:string,lastName:string,domain:string}} p
 * @param {{smtp?:boolean}} opts
 */
export async function verifyFounder(p, { smtp = true } = {}) {
  const candidates = emailCandidates(p.firstName, p.lastName, p.domain);
  const mx = await lookupMx(p.domain);
  let catchAll = null;
  let method = "patterns";
  if (mx === null) {
    candidates.forEach((c) => (c.status = "unchecked"));
    return { domain: p.domain, mx: [], provider: "unknown", catchAll, method, ...pickBestUnchecked(candidates) };
  }
  method = "patterns+mx";
  if (mx.length && smtp) {
    const random = `zz${Math.random().toString(36).slice(2, 10)}@${p.domain}`;
    const probe = await smtpProbe(mx[0], [random, ...candidates.map((c) => c.email)]);
    const reachable = Object.values(probe).some((v) => v !== "unknown");
    if (reachable) {
      method = "patterns+mx+smtp";
      catchAll = probe[random] === "valid";
      candidates.forEach((c) => (c.status = catchAll ? "catch_all" : probe[c.email]));
    } else {
      candidates.forEach((c) => (c.status = "unknown"));
      method = "patterns+mx (port 25 unreachable)";
    }
  } else {
    candidates.forEach((c) => (c.status = mx.length ? "unknown" : "invalid"));
  }
  return { domain: p.domain, mx, provider: mxProvider(mx), catchAll, method, candidates, ...pickBest(candidates, { catchAll, mx }) };
}

function pickBestUnchecked(candidates) {
  const top = candidates[0];
  return { candidates, best: top?.email ?? null, confidence: top ? Math.min(0.45, 0.1 + top.prior) : 0, status: "unchecked" };
}
