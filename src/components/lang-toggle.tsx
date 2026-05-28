"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { altLocale, type Locale } from "@/i18n/locale";

export function LangToggle({ locale }: { locale: Locale }) {
  const pathname = usePathname() || "/";
  const other = altLocale(locale);

  let target: string;
  if (locale === "ko") {
    target = pathname === "/" ? "/en" : `/en${pathname}`;
  } else {
    target = pathname.replace(/^\/en(\/|$)/, "/").replace(/\/$/, "") || "/";
  }

  return (
    <Link
      href={target}
      className={cn(
        "h-8 px-2.5 rounded-md inline-flex items-center gap-1 text-[12px] font-mono text-muted hover:text-ink hover:bg-surface transition-colors border border-line",
      )}
      aria-label={`Switch to ${other}`}
      title={other === "ko" ? "한국어로" : "Switch to English"}
    >
      <span className={locale === "ko" ? "text-ink font-semibold" : ""}>KO</span>
      <span className="opacity-40">/</span>
      <span className={locale === "en" ? "text-ink font-semibold" : ""}>EN</span>
    </Link>
  );
}
