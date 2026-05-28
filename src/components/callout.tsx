import { ReactNode } from "react";
import { cn } from "@/lib/utils";
import type { Locale } from "@/i18n/locale";

type Variant = "info" | "warn" | "good" | "key";

const variants: Record<
  Variant,
  { bg: string; bd: string; ic: string; label: { ko: string; en: string } }
> = {
  info: {
    bg: "bg-accent-bg",
    bd: "border-accent-border",
    ic: "text-accent2",
    label: { ko: "참고", en: "Note" },
  },
  warn: {
    bg: "bg-warn-bg",
    bd: "border-warn-border",
    ic: "text-warn",
    label: { ko: "주의", en: "Heads up" },
  },
  good: {
    bg: "bg-good-bg",
    bd: "border-good-border",
    ic: "text-good",
    label: { ko: "정리", en: "Recap" },
  },
  key: {
    bg: "bg-warm-bg",
    bd: "border-warm-border",
    ic: "text-warm",
    label: { ko: "핵심", en: "Key idea" },
  },
};

export function Callout({
  children,
  variant = "info",
  title,
  locale = "ko",
}: {
  children: ReactNode;
  variant?: Variant;
  title?: string;
  locale?: Locale;
}) {
  const v = variants[variant];
  return (
    <div
      className={cn("not-prose my-6 rounded-xl border px-5 py-4", v.bg, v.bd)}
    >
      <div
        className={cn(
          "text-[11px] font-mono uppercase tracking-wider mb-1",
          v.ic,
        )}
      >
        {title ?? v.label[locale]}
      </div>
      <div className="text-[15px] text-ink leading-relaxed">{children}</div>
    </div>
  );
}
