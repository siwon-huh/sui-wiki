import { cn } from "@/lib/utils";
import { ReactNode } from "react";

/**
 * Inline accent for a short code-like identifier inside running text.
 * Renders as a colored monospace word with no background or border,
 * so the line keeps its baseline.
 */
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
        "whitespace-nowrap",
        mono && "font-mono",
        tone === "default" && "text-inkSoft",
        tone === "accent" && "text-accent2",
        tone === "warm" && "text-warm",
        tone === "good" && "text-good",
        tone === "warn" && "text-warn",
        tone === "bad" && "text-bad",
        tone === "purple" && "text-purple",
      )}
    >
      {children}
    </span>
  );
}
