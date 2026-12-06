export type Stage = "Seed" | "Early" | "Growth" | "Public";

export interface Company {
  id: string;
  name: string;
  website: string | null;
  domain: string | null;
  oneLiner: string;
  description: string;
  sector: string;
  tags: string[];
  city: string;
  founded: number;
  stage: Stage;
  teamSize: number | null;
  hiring: boolean | null;
  ycBatch: string | null;
  ycUrl: string | null;
  why: string;
  sources: string[];
}

export interface Founder {
  id: string;
  companyId: string;
  name: string;
  firstName: string;
  lastName: string;
  role: string;
  education: string[];
  past: string[];
  interests: string[];
  hometown: string | null;
  bio: string;
  sources: string[];
}

export interface EducationEntry {
  school: string;
  degree?: string;
  year?: string;
}

export interface Project {
  name: string;
  description?: string;
}

export type TargetRole =
  | "Software Engineering"
  | "AI / ML"
  | "Product"
  | "Design"
  | "Growth & Marketing"
  | "Founder's Office";

export interface Profile {
  name: string;
  email: string;
  city: string;
  hometown: string;
  education: EducationEntry[];
  companies: string[];
  skills: string[];
  interests: string[];
  projects: Project[];
  links: string[];
  targetRole: TargetRole;
  sectors: string[]; // taxonomy tags the user chose
  stages: Stage[];
  about: string; // "outside work" free text
  extractedWith?: string; // "rules" | model name
}

export type ReasonKind =
  | "school"
  | "school-network"
  | "company"
  | "sector"
  | "skill"
  | "role"
  | "hiring"
  | "stage"
  | "city"
  | "hometown"
  | "interest";

export interface Reason {
  kind: ReasonKind;
  label: string; // short chip text, e.g. "IIT Bombay"
  detail: string; // sentence, e.g. "You both studied at IIT Bombay"
  points: number;
  /** true when the reason is a shared fact both people have (used for emails) */
  shared: boolean;
}

export interface Match {
  founder: Founder;
  company: Company;
  score: number; // 0–100
  raw: number;
  reasons: Reason[];
}

export type DraftMethod = "llm" | "template";

export interface TruthCheck {
  ok: boolean;
  checked: string[];
  unknown: string[];
}

export interface Draft {
  subject: string;
  body: string;
  method: DraftMethod;
  model?: string;
  tone: Tone;
  createdAt: number;
  editedAt?: number;
  factsUsed: string[];
  note?: string;
}

export type Tone = "warm" | "concise" | "bold";

export type OutreachStatus = "drafted" | "sent" | "replied" | "call" | "closed";

export interface OutreachEvent {
  type: "drafted" | "sent" | "replied" | "call" | "closed" | "note" | "followup";
  at: number;
  note?: string;
}

export interface Outreach {
  founderId: string;
  status: OutreachStatus;
  events: OutreachEvent[];
  notes: string;
  followUpAt?: number;
  previewUrl?: string;
  sentTo?: string;
  outcome?: string;
}

export type EmailStatus =
  | "valid"
  | "invalid"
  | "catch_all"
  | "unknown"
  | "no_mx"
  | "unchecked";

export interface EmailCandidate {
  email: string;
  pattern: string;
  prior: number;
  status?: EmailStatus;
}

export interface EmailResult {
  founderId: string;
  domain: string;
  mx: string[];
  catchAll: boolean | null;
  best: string | null;
  confidence: number; // 0–1
  status: EmailStatus;
  candidates: EmailCandidate[];
  checkedAt?: string;
  method: string;
}
