"use client";
import clsx from "clsx";
import { ArrowRight, Briefcase, FileText, GraduationCap, Heart, Loader2, Plus, Rocket, Sparkles, Upload, Wrench } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { DemoButton } from "@/components/DemoButton";
import { Button, Chip, PageHeader, ToggleChip, toast } from "@/components/ui";
import { normalizeCity, SECTOR_TAGS } from "@/lib/taxonomy";
import { useHydrated, useStore } from "@/lib/store";
import type { EducationEntry, Profile, Project, Stage, TargetRole } from "@/lib/types";

const ROLES: TargetRole[] = ["Software Engineering", "AI / ML", "Product", "Design", "Growth & Marketing", "Founder's Office"];
const STAGES: Stage[] = ["Seed", "Early", "Growth", "Public"];

const blank: Profile = {
  name: "",
  email: "",
  city: "",
  hometown: "",
  education: [],
  companies: [],
  skills: [],
  interests: [],
  projects: [],
  links: [],
  targetRole: "Software Engineering",
  sectors: [],
  stages: ["Early", "Growth"],
  about: "",
};

function ListEditor({
  icon,
  title,
  items,
  onChange,
  placeholder,
  kind,
}: {
  icon: React.ReactNode;
  title: string;
  items: string[];
  onChange: (v: string[]) => void;
  placeholder: string;
  kind: "school" | "company" | "skill" | "interest" | "neutral";
}) {
  const [v, setV] = useState("");
  const add = () => {
    const parts = v.split(",").map((s) => s.trim()).filter(Boolean);
    if (parts.length) onChange(Array.from(new Set([...items, ...parts])));
    setV("");
  };
  return (
    <div className="border-t border-line py-4 first:border-t-0">
      <div className="mb-2 flex items-center gap-2 text-[13px] font-semibold text-ink">
        <span className="text-ink-3">{icon}</span> {title}
        <span className="font-mono text-[11px] font-normal text-ink-3">{items.length}</span>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {items.map((it) => (
          <Chip key={it} kind={kind} onRemove={() => onChange(items.filter((x) => x !== it))}>
            {it}
          </Chip>
        ))}
        <div className="flex items-center">
          <input
            value={v}
            onChange={(e) => setV(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), add())}
            onBlur={add}
            placeholder={placeholder}
            className="w-40 rounded-full border border-dashed border-line-2 bg-transparent px-3 py-[3px] text-[12px] outline-none focus:border-teal"
          />
        </div>
      </div>
    </div>
  );
}

export default function Onboard() {
  const router = useRouter();
  const hydrated = useHydrated();
  const { profile, setProfile, setResume, resume } = useStore();
  const [p, setP] = useState<Profile>(blank);
  const [busy, setBusy] = useState(false);
  const [method, setMethod] = useState<string | null>(null);
  const [mode, setMode] = useState<"upload" | "paste">("upload");
  const [paste, setPaste] = useState("");
  const [drag, setDrag] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const [read, setRead] = useState(false);

  useEffect(() => {
    if (hydrated && profile) {
      setP({ ...blank, ...profile });
      setMethod(profile.extractedWith ?? null);
      setRead(true);
    }
  }, [hydrated]); // eslint-disable-line react-hooks/exhaustive-deps

  const up = <K extends keyof Profile>(k: K, v: Profile[K]) => setP((x) => ({ ...x, [k]: v }));

  async function runExtract(form: FormData | { text: string }) {
    setBusy(true);
    try {
      const res =
        form instanceof FormData
          ? await fetch("/api/extract", { method: "POST", body: form })
          : await fetch("/api/extract", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...form, about: p.about }) });
      const j = await res.json();
      if (!res.ok) throw new Error(j.error || "Extraction failed");
      const got = j.profile as Partial<Profile>;
      setP((x) => ({
        ...x,
        name: x.name || got.name || "",
        email: x.email || got.email || "",
        city: x.city || got.city || "",
        education: (got.education?.length ? got.education : x.education) as EducationEntry[],
        companies: got.companies?.length ? got.companies : x.companies,
        skills: got.skills?.length ? got.skills : x.skills,
        interests: Array.from(new Set([...(x.interests || []), ...(got.interests || [])])),
        projects: (got.projects?.length ? got.projects : x.projects) as Project[],
        links: got.links?.length ? got.links : x.links,
        extractedWith: j.method,
      }));
      setMethod(j.method);
      setRead(true);
      if (j.warning) toast(j.warning, "warn");
      return j.text as string;
    } catch (e) {
      toast((e as Error).message, "err");
      return null;
    } finally {
      setBusy(false);
    }
  }

  async function onFile(file: File) {
    if (!/pdf|text/.test(file.type) && !/\.(pdf|txt|md)$/i.test(file.name)) return toast("Please upload a PDF (or .txt) CV.", "err");
    const fd = new FormData();
    fd.append("file", file);
    fd.append("about", p.about);
    const text = await runExtract(fd);
    if (text != null) {
      let dataUrl: string | undefined;
      if (file.size < 1.2 * 1024 * 1024) {
        dataUrl = await new Promise((res) => {
          const r = new FileReader();
          r.onload = () => res(String(r.result));
          r.readAsDataURL(file);
        });
      }
      setResume({ fileName: file.name, dataUrl, text });
    }
  }

  const canGo = p.name.trim() && (p.education.length || p.companies.length || p.skills.length);

  function save() {
    const final: Profile = { ...p, city: normalizeCity(p.city), hometown: normalizeCity(p.hometown) };
    setProfile(final);
    toast("Profile saved — ranking founders…");
    router.push("/people");
  }

  return (
    <div>
      <PageHeader
        eyebrow="Step 1 of 4"
        title={
          <>
            Tell Sutra <span className="italic">who you are</span>
          </>
        }
        sub="Your CV gives the facts. A few answers give the direction. Everything stays in this browser."
        right={<DemoButton size="md" label="Use the sample profile" />}
      />

      <div className="grid gap-6 lg:grid-cols-[1fr_1.05fr]">
        {/* LEFT — input */}
        <div className="space-y-5">
          <section className="card p-5">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display text-[21px]">Your CV</h2>
              <div className="flex rounded-full bg-paper-2 p-0.5 text-[12.5px]">
                {(["upload", "paste"] as const).map((m) => (
                  <button key={m} onClick={() => setMode(m)} className={clsx("rounded-full px-3 py-1 font-medium capitalize", mode === m ? "bg-card shadow-sm" : "text-ink-3")}>
                    {m === "upload" ? "Upload PDF" : "Paste text"}
                  </button>
                ))}
              </div>
            </div>
            {mode === "upload" ? (
              <div
                onDragOver={(e) => (e.preventDefault(), setDrag(true))}
                onDragLeave={() => setDrag(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDrag(false);
                  const f = e.dataTransfer.files?.[0];
                  if (f) onFile(f);
                }}
                onClick={() => fileRef.current?.click()}
                className={clsx(
                  "flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-10 text-center transition-colors",
                  drag ? "border-teal bg-teal-soft/50" : "border-line-2 hover:border-teal/60 hover:bg-paper"
                )}
              >
                <input ref={fileRef} type="file" accept=".pdf,.txt,.md,application/pdf" hidden onChange={(e) => e.target.files?.[0] && onFile(e.target.files[0])} />
                {busy ? (
                  <>
                    <Loader2 className="mb-3 animate-spin text-teal" size={28} />
                    <div className="font-medium">Reading your CV…</div>
                    <div className="mt-1 text-[13px] text-ink-3">The local model can take 10–30 seconds the first time.</div>
                  </>
                ) : (
                  <>
                    <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-teal-soft text-teal">
                      <Upload size={20} />
                    </span>
                    <div className="font-medium">Drop your CV here, or click to choose</div>
                    <div className="mt-1 text-[13px] text-ink-3">PDF up to 8 MB · text-based PDFs work best</div>
                    {resume?.fileName && (
                      <div className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-paper-2 px-3 py-1 text-[12px] text-ink-2">
                        <FileText size={12} /> {resume.fileName}
                      </div>
                    )}
                  </>
                )}
              </div>
            ) : (
              <div>
                <textarea
                  value={paste}
                  onChange={(e) => setPaste(e.target.value)}
                  rows={9}
                  placeholder="Paste your CV or LinkedIn 'About' + experience here…"
                  className="field resize-y font-mono text-[12.5px]"
                />
                <div className="mt-3 flex justify-end">
                  <Button
                    disabled={busy || paste.trim().length < 40}
                    onClick={async () => {
                      const t = await runExtract({ text: paste });
                      if (t != null) setResume({ fileName: "pasted-text.txt", text: t });
                    }}
                  >
                    {busy ? <Loader2 size={15} className="animate-spin" /> : <Sparkles size={15} />} Read it
                  </Button>
                </div>
              </div>
            )}
          </section>

          <section className="card space-y-4 p-5">
            <h2 className="font-display text-[21px]">A few answers</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block">
                <span className="label">Your name</span>
                <input className="field mt-1" value={p.name} onChange={(e) => up("name", e.target.value)} placeholder="Aarav Mehta" />
              </label>
              <label className="block">
                <span className="label">Your email · test sends go here</span>
                <input className="field mt-1" type="email" value={p.email} onChange={(e) => up("email", e.target.value)} placeholder="you@gmail.com" />
              </label>
              <label className="block">
                <span className="label">City you live in</span>
                <input className="field mt-1" value={p.city} onChange={(e) => up("city", e.target.value)} placeholder="Bengaluru" />
              </label>
              <label className="block">
                <span className="label">Where you grew up</span>
                <input className="field mt-1" value={p.hometown} onChange={(e) => up("hometown", e.target.value)} placeholder="Mangaluru" />
              </label>
            </div>
            <div>
              <span className="label">What are you looking for?</span>
              <div className="mt-2 flex flex-wrap gap-2">
                {ROLES.map((r) => (
                  <ToggleChip key={r} on={p.targetRole === r} onClick={() => up("targetRole", r)}>
                    {r}
                  </ToggleChip>
                ))}
              </div>
            </div>
            <div>
              <span className="label">Spaces you&apos;re drawn to · pick a few</span>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {SECTOR_TAGS.map((s) => (
                  <ToggleChip
                    key={s.tag}
                    on={p.sectors.includes(s.tag)}
                    onClick={() => up("sectors", p.sectors.includes(s.tag) ? p.sectors.filter((x) => x !== s.tag) : [...p.sectors, s.tag])}
                  >
                    {s.label}
                  </ToggleChip>
                ))}
              </div>
            </div>
            <div>
              <span className="label">Company stage</span>
              <div className="mt-2 flex flex-wrap gap-2">
                {STAGES.map((s) => (
                  <ToggleChip key={s} on={p.stages.includes(s)} onClick={() => up("stages", p.stages.includes(s) ? p.stages.filter((x) => x !== s) : [...p.stages, s])}>
                    {s}
                  </ToggleChip>
                ))}
              </div>
            </div>
            <label className="block">
              <span className="label">Outside of work and studies</span>
              <textarea
                className="field mt-1"
                rows={3}
                value={p.about}
                onChange={(e) => up("about", e.target.value)}
                placeholder="I run the campus quiz club, play rapid chess, volunteer at…"
              />
            </label>
          </section>
        </div>

        {/* RIGHT — what Sutra read */}
        <div className="lg:sticky lg:top-24 lg:self-start">
          <section className="card overflow-hidden">
            <div className="flex items-center justify-between border-b border-line bg-paper-2/60 px-5 py-3">
              <div>
                <h2 className="font-display text-[21px]">What Sutra read</h2>
                <p className="text-[12.5px] text-ink-3">Edit anything — only these facts are ever used in emails.</p>
              </div>
              {method && (
                <span className="rounded-full border border-teal/20 bg-teal-soft px-2.5 py-1 font-mono text-[11px] text-teal-ink">
                  {method === "rules" ? "read by rules" : method === "sample profile" ? "sample" : `read by ${method}`}
                </span>
              )}
            </div>
            <div className="px-5 pb-2">
              {!read && !busy && (
                <div className="py-10 text-center text-[14px] text-ink-3">Upload your CV and the facts Sutra finds will appear here.</div>
              )}
              {busy && (
                <div className="space-y-3 py-6">
                  {[0, 1, 2, 3].map((i) => (
                    <div key={i} className="h-8 animate-pulse rounded-xl bg-paper-2" style={{ width: `${90 - i * 12}%` }} />
                  ))}
                </div>
              )}
              {(read || p.education.length > 0) && !busy && (
                <>
                  <div className="border-t border-line py-4 first:border-t-0">
                    <div className="mb-2 flex items-center gap-2 text-[13px] font-semibold">
                      <span className="text-ink-3">
                        <GraduationCap size={15} />
                      </span>
                      Education
                    </div>
                    <div className="space-y-2">
                      {p.education.map((e, i) => (
                        <div key={i} className="flex items-center gap-2">
                          <input
                            className="field !py-1.5 !text-[13px]"
                            value={e.school}
                            onChange={(ev) => up("education", p.education.map((x, j) => (j === i ? { ...x, school: ev.target.value } : x)))}
                          />
                          <input
                            className="field !w-28 !py-1.5 !text-[13px]"
                            value={e.degree ?? ""}
                            placeholder="Degree"
                            onChange={(ev) => up("education", p.education.map((x, j) => (j === i ? { ...x, degree: ev.target.value } : x)))}
                          />
                          <input
                            className="field !w-20 !py-1.5 !text-[13px]"
                            value={e.year ?? ""}
                            placeholder="Year"
                            onChange={(ev) => up("education", p.education.map((x, j) => (j === i ? { ...x, year: ev.target.value } : x)))}
                          />
                          <button className="px-1 text-ink-3 hover:text-vermilion" onClick={() => up("education", p.education.filter((_, j) => j !== i))} aria-label="Remove">
                            ×
                          </button>
                        </div>
                      ))}
                      <button className="inline-flex items-center gap-1 text-[12.5px] font-medium text-teal" onClick={() => up("education", [...p.education, { school: "" }])}>
                        <Plus size={13} /> Add school
                      </button>
                    </div>
                  </div>
                  <ListEditor icon={<Briefcase size={15} />} title="Companies & internships" kind="company" items={p.companies} onChange={(v) => up("companies", v)} placeholder="+ add company" />
                  <ListEditor icon={<Wrench size={15} />} title="Skills" kind="skill" items={p.skills} onChange={(v) => up("skills", v)} placeholder="+ add skill" />
                  <ListEditor icon={<Heart size={15} />} title="Interests" kind="interest" items={p.interests} onChange={(v) => up("interests", v)} placeholder="+ add interest" />
                  <div className="border-t border-line py-4">
                    <div className="mb-2 flex items-center gap-2 text-[13px] font-semibold">
                      <span className="text-ink-3">
                        <Rocket size={15} />
                      </span>
                      Projects
                    </div>
                    <div className="space-y-2">
                      {p.projects.map((pr, i) => (
                        <div key={i} className="rounded-xl border border-line bg-paper/60 p-2">
                          <div className="flex gap-2">
                            <input className="field !py-1.5 !text-[13px] font-medium" value={pr.name} onChange={(ev) => up("projects", p.projects.map((x, j) => (j === i ? { ...x, name: ev.target.value } : x)))} />
                            <button className="px-1 text-ink-3 hover:text-vermilion" onClick={() => up("projects", p.projects.filter((_, j) => j !== i))} aria-label="Remove">
                              ×
                            </button>
                          </div>
                          <input
                            className="field mt-1.5 !py-1.5 !text-[12.5px]"
                            placeholder="One line on what it does (used in emails)"
                            value={pr.description ?? ""}
                            onChange={(ev) => up("projects", p.projects.map((x, j) => (j === i ? { ...x, description: ev.target.value } : x)))}
                          />
                        </div>
                      ))}
                      <button className="inline-flex items-center gap-1 text-[12.5px] font-medium text-teal" onClick={() => up("projects", [...p.projects, { name: "" }])}>
                        <Plus size={13} /> Add project
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
            <div className="flex items-center justify-between gap-3 border-t border-line bg-paper-2/40 px-5 py-4">
              <span className="text-[12.5px] text-ink-3">{canGo ? "Looks good. You can edit later." : "Add your name and at least a school, company or skill."}</span>
              <Button onClick={save} disabled={!canGo} size="lg">
                Find my people <ArrowRight size={17} />
              </Button>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
