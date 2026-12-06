export interface Candidate { email: string; pattern: string; prior: number; status?: string }
export const PATTERNS: { id: string; prior: number; make: (f: string, l: string) => string | null }[];
export function cleanNamePart(s: string): string;
export function emailCandidates(firstName: string, lastName: string, domain: string): Candidate[];
export function pickBest(candidates: Candidate[], o: { catchAll: boolean | null; mx: string[] | null }): { best: string | null; confidence: number; status: string };
