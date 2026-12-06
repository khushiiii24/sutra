export function lookupMx(domain: string): Promise<string[] | null>;
export function mxProvider(mx?: string[]): string;
export function smtpProbe(host: string, emails: string[], o?: { from?: string; helo?: string; timeout?: number; port?: number }): Promise<Record<string, "valid" | "invalid" | "unknown">>;
export function verifyFounder(
  p: { firstName: string; lastName: string; domain: string },
  o?: { smtp?: boolean }
): Promise<{ domain: string; mx: string[]; provider: string; catchAll: boolean | null; method: string; candidates: { email: string; pattern: string; prior: number; status?: string }[]; best: string | null; confidence: number; status: string }>;
