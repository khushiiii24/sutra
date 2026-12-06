"use client";
import { Sparkles } from "lucide-react";
import { useRouter } from "next/navigation";
import { DEMO_CV_TEXT, DEMO_PROFILE } from "@/lib/demo";
import { useStore } from "@/lib/store";
import { Button } from "./ui";

export function DemoButton({ size = "lg" as const, label = "Try a sample profile" }: { size?: "sm" | "md" | "lg"; label?: string }) {
  const router = useRouter();
  const { setProfile, setResume, profile } = useStore();
  return (
    <Button
      variant="secondary"
      size={size}
      onClick={() => {
        setProfile({ ...DEMO_PROFILE, email: profile?.email || "" });
        setResume({ fileName: "aarav-mehta-sample.txt", text: DEMO_CV_TEXT });
        router.push("/people");
      }}
    >
      <Sparkles size={16} className="text-marigold" /> {label}
    </Button>
  );
}
