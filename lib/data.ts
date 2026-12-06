import db from "@/data/startups.json";
import pool from "@/data/yc_india_pool.json";
import emailResults from "@/data/email_results.json";
import type { Company, EmailResult, Founder } from "./types";

export const companies = db.companies as Company[];
export const founders = db.founders as Founder[];
export const generatedAt = db.generatedAt;

export const companyById = new Map(companies.map((c) => [c.id, c]));
export const founderById = new Map(founders.map((f) => [f.id, f]));

export interface PoolCompany {
  name: string;
  slug: string;
  website: string | null;
  oneLiner: string;
  teamSize: number | null;
  industry: string;
  tags: string[];
  hiring: boolean;
  batch: string;
  status: string;
  location: string;
  ycUrl: string;
  curated: boolean;
}
export const ycPool = pool as PoolCompany[];

export const emailData = emailResults as {
  generatedAt: string;
  mode: string;
  note?: string;
  summary?: Record<string, number>;
  results: Record<string, EmailResult>;
};

export const cities = Array.from(new Set(companies.map((c) => c.city))).sort();
export const sectors = Array.from(new Set(companies.map((c) => c.sector))).sort();
