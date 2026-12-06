"use client";
/**
 * All user state lives in the browser (localStorage). Nothing about the user
 * is stored on a server — the CV text only leaves the browser for the local
 * extraction/drafting routes.
 */
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { useEffect, useState } from "react";
import type { Draft, Outreach, OutreachEvent, OutreachStatus, Profile } from "./types";

export interface Resume {
  fileName: string;
  dataUrl?: string; // base64 PDF, only if small enough to keep
  text: string;
}

interface State {
  profile: Profile | null;
  resume: Resume | null;
  shortlist: string[];
  skipped: string[];
  drafts: Record<string, Draft>;
  outreach: Record<string, Outreach>;
  activeDraftId: string | null;
  setProfile: (p: Profile) => void;
  setResume: (r: Resume | null) => void;
  toggleShortlist: (id: string, on?: boolean) => void;
  setShortlist: (ids: string[]) => void;
  skip: (id: string) => void;
  unskip: (id: string) => void;
  saveDraft: (id: string, d: Draft) => void;
  updateDraft: (id: string, patch: Partial<Draft>) => void;
  setActiveDraft: (id: string | null) => void;
  logEvent: (id: string, e: Omit<OutreachEvent, "at"> & { at?: number }, patch?: Partial<Outreach>) => void;
  moveTo: (id: string, status: OutreachStatus, note?: string) => void;
  updateOutreach: (id: string, patch: Partial<Outreach>) => void;
  reset: () => void;
}

const empty = {
  profile: null,
  resume: null,
  shortlist: [],
  skipped: [],
  drafts: {},
  outreach: {},
  activeDraftId: null,
};

export const useStore = create<State>()(
  persist(
    (set, get) => ({
      ...empty,
      setProfile: (profile) => set({ profile }),
      setResume: (resume) => set({ resume }),
      toggleShortlist: (id, on) =>
        set((s) => {
          const has = s.shortlist.includes(id);
          const want = on ?? !has;
          return { shortlist: want ? (has ? s.shortlist : [...s.shortlist, id]) : s.shortlist.filter((x) => x !== id) };
        }),
      setShortlist: (ids) => set({ shortlist: Array.from(new Set(ids)) }),
      skip: (id) => set((s) => ({ skipped: [...new Set([...s.skipped, id])], shortlist: s.shortlist.filter((x) => x !== id) })),
      unskip: (id) => set((s) => ({ skipped: s.skipped.filter((x) => x !== id) })),
      saveDraft: (id, d) => {
        set((s) => ({ drafts: { ...s.drafts, [id]: d } }));
        if (!get().outreach[id]) get().logEvent(id, { type: "drafted" }, { status: "drafted" });
      },
      updateDraft: (id, patch) =>
        set((s) => (s.drafts[id] ? { drafts: { ...s.drafts, [id]: { ...s.drafts[id], ...patch, editedAt: Date.now() } } } : {})),
      setActiveDraft: (activeDraftId) => set({ activeDraftId }),
      logEvent: (id, e, patch = {}) =>
        set((s) => {
          const cur: Outreach = s.outreach[id] ?? { founderId: id, status: "drafted", events: [], notes: "" };
          return {
            outreach: {
              ...s.outreach,
              [id]: { ...cur, ...patch, events: [...cur.events, { ...e, at: e.at ?? Date.now() }] },
            },
          };
        }),
      moveTo: (id, status, note) => {
        const type = status === "drafted" ? "drafted" : status;
        const patch: Partial<Outreach> = { status };
        if (status === "sent") patch.followUpAt = Date.now() + 4 * 864e5;
        if (status === "replied" || status === "call" || status === "closed") patch.followUpAt = undefined;
        get().logEvent(id, { type, note }, patch);
      },
      updateOutreach: (id, patch) =>
        set((s) => (s.outreach[id] ? { outreach: { ...s.outreach, [id]: { ...s.outreach[id], ...patch } } } : {})),
      reset: () => set({ ...empty }),
    }),
    { name: "sutra-v1", version: 1 }
  )
);

/** Avoid SSR/localStorage hydration mismatches. */
export function useHydrated() {
  const [h, setH] = useState(false);
  useEffect(() => setH(true), []);
  return h;
}
