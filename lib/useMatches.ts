"use client";
import { useMemo } from "react";
import { companyById, founders } from "./data";
import { rankFounders } from "./match";
import { useStore } from "./store";
import type { Match } from "./types";

export function useMatches(): { matches: Match[]; byId: Map<string, Match> } {
  const profile = useStore((s) => s.profile);
  return useMemo(() => {
    if (!profile) return { matches: [], byId: new Map() };
    const matches = rankFounders(profile, founders, companyById);
    return { matches, byId: new Map(matches.map((m) => [m.founder.id, m])) };
  }, [profile]);
}
