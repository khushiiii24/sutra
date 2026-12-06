import type { Profile } from "./types";

/** A fictional sample user so reviewers can try the full flow in one click. */
export const DEMO_PROFILE: Profile = {
  name: "Aarav Mehta",
  email: "",
  city: "Bengaluru",
  hometown: "Mangaluru",
  education: [{ school: "IIT Kharagpur", degree: "B.Tech", year: "2027" }],
  companies: ["Flipkart", "Razorpay"],
  skills: ["TypeScript", "React", "Node.js", "Python", "PostgreSQL", "LLMs", "RAG", "Docker", "Payments"],
  interests: ["quizzing", "chess", "open source", "investing"],
  projects: [
    { name: "LedgerLens", description: "an open-source UPI statement parser that categorises spends with a local LLM" },
    { name: "CampusCart", description: "a hostel grocery-delivery app used by 1,200 students" },
  ],
  links: ["https://github.com/aarav-demo"],
  targetRole: "Software Engineering",
  sectors: ["fintech", "genai", "devtools"],
  stages: ["Early", "Growth"],
  about: "I run the campus quiz club, play rapid chess, and contribute to open-source fintech tools.",
  extractedWith: "sample profile",
};

export const DEMO_CV_TEXT = `Aarav Mehta
Bengaluru · aarav@example.com · github.com/aarav-demo

EDUCATION
Indian Institute of Technology, Kharagpur — B.Tech, Computer Science, 2027

EXPERIENCE
Software Engineering Intern at Razorpay — May–Jul 2026
• Built reconciliation dashboards in React and Node.js over PostgreSQL
SDE Intern at Flipkart — Dec 2025
• Worked on catalogue search ranking in Python

PROJECTS
LedgerLens
• Open-source UPI statement parser that categorises spends with a local LLM (RAG, Ollama)
CampusCart
• Hostel grocery-delivery app used by 1,200 students

SKILLS
TypeScript, React, Node.js, Python, PostgreSQL, Docker, LLMs, RAG

INTERESTS
Quizzing, chess, open source, investing`;
