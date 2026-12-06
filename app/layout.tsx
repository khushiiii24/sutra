import type { Metadata } from "next";
import "@fontsource-variable/fraunces";
import "@fontsource-variable/inter";
import "@fontsource/jetbrains-mono/400.css";
import "@fontsource/jetbrains-mono/600.css";
import "./globals.css";
import { Header } from "@/components/Header";
import { Toaster } from "@/components/ui";

export const metadata: Metadata = {
  title: "Sutra — cold emails with a common thread",
  description:
    "Rank Indian startup founders by what you genuinely share, and send each a short, true email. Open-source models, no API keys.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen">
        <Header />
        <main className="mx-auto max-w-[1240px] px-5 pb-24 pt-8">{children}</main>
        <footer className="mx-auto max-w-[1240px] px-5 pb-10 text-[12px] text-ink-3">
          Sutra · built for the Proofr assignment · open-source models via Ollama · your data stays in your browser
        </footer>
        <Toaster />
      </body>
    </html>
  );
}
