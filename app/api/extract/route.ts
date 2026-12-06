import { NextResponse } from "next/server";
import { extractText, getDocumentProxy } from "unpdf";
import { extractProfile, groundToText, mergeProfiles } from "@/lib/extract";
import { llmExtract, ollamaStatus } from "@/lib/llm";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(req: Request) {
  let text = "";
  let about = "";
  let useLLM = true;
  try {
    const ct = req.headers.get("content-type") || "";
    if (ct.includes("multipart/form-data")) {
      const form = await req.formData();
      about = String(form.get("about") || "");
      useLLM = form.get("fast") !== "1";
      const file = form.get("file");
      if (file && typeof file !== "string") {
        if (file.size > 8 * 1024 * 1024) return NextResponse.json({ error: "PDF is larger than 8 MB." }, { status: 413 });
        const buf = new Uint8Array(await file.arrayBuffer());
        if (file.name.toLowerCase().endsWith(".pdf") || file.type === "application/pdf") {
          const pdf = await getDocumentProxy(buf);
          const out = await extractText(pdf, { mergePages: true });
          text = Array.isArray(out.text) ? out.text.join("\n") : out.text;
        } else {
          text = new TextDecoder().decode(buf);
        }
      }
      text = text || String(form.get("text") || "");
    } else {
      const j = await req.json();
      text = String(j.text || "");
      about = String(j.about || "");
      useLLM = !j.fast;
    }
  } catch (e) {
    return NextResponse.json({ error: `Couldn't read that file: ${(e as Error).message}` }, { status: 400 });
  }

  text = text.replace(/\u0000/g, "").trim();
  if (text.length < 40) {
    return NextResponse.json(
      { error: "Couldn't find readable text. If your CV is a scanned image, paste the text instead." },
      { status: 422 }
    );
  }

  // PDF text often loses line breaks between sections; re-insert before common headings
  const withBreaks = text.replace(
    /\s(EDUCATION|EXPERIENCE|WORK EXPERIENCE|INTERNSHIPS?|PROJECTS|SKILLS|TECHNICAL SKILLS|ACHIEVEMENTS|INTERESTS|HOBBIES|POSITIONS OF RESPONSIBILITY|EXTRA[- ]CURRICULARS?)\b/g,
    "\n$1\n"
  );
  const rules = extractProfile(withBreaks, about);
  let profile = rules;
  let method = "rules";
  let warning: string | undefined;

  if (useLLM) {
    const st = await ollamaStatus();
    if (st.available) {
      try {
        const llm = groundToText(await llmExtract(withBreaks, st.model), withBreaks); // drop anything not in the CV
        profile = mergeProfiles(rules, llm); // rules win on conflicts, model adds recall
        method = st.model;
      } catch (e) {
        warning = `Local model failed (${(e as Error).message.slice(0, 80)}); used rules instead.`;
      }
    }
  }
  profile.extractedWith = method;
  return NextResponse.json({ profile, text: withBreaks.slice(0, 20000), method, warning });
}
