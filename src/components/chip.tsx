import { cn } from "@/lib/utils";
import { ReactNode } from "react";

export function Chip({
  children,
  tone = "default",
  mono = true,
}: {
  children: ReactNode;
  tone?: "default" | "accent" | "warm" | "good" | "warn" | "bad" | "purple";
  mono?: boolean;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center px-2 py-0.5 rounded-md text-[11px] border",
        mono && "font-mono",
        tone === "default" && "bg-surface2 border-line text-muted",
        tone === "accent" && "bg-accent-bg border-accent-border text-accent2",
        tone === "warm" && "bg-warm-bg border-warm-border text-warm",
        tone === "good" && "bg-good-bg border-good-border text-good",
        tone === "warn" && "bg-warn-bg border-warn-border text-warn",
        tone === "bad" && "bg-bad-bg border-bad-border text-bad",
        tone === "purple" && "bg-purple-bg border-purple-border text-purple",
      )}
    >
      {children}
    </span>
  );
}
