"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { ThemeToggle } from "./theme-toggle";
import { LangToggle } from "./lang-toggle";
import { dict } from "@/i18n/dict";
import { prefix, type Locale } from "@/i18n/locale";

export function Nav({ locale }: { locale: Locale }) {
  const pathname = usePathname() || "/";
  const [scrolled, setScrolled] = useState(false);
  const d = dict(locale);

  const links = [
    { href: prefix(locale, "/articles"), label: d.nav.articles },
    { href: prefix(locale, "/about"), label: d.nav.about },
    { href: prefix(locale, "/resources"), label: d.nav.resources },
  ];

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={cn(
        "fixed top-0 left-0 right-0 z-50 transition-all duration-300",
        scrolled
          ? "backdrop-blur-xl bg-bg-overlay border-b border-line"
          : "bg-transparent border-b border-transparent",
      )}
    >
      <div className="mx-auto max-w-6xl px-6 h-16 flex items-center justify-between">
        <Link href={prefix(locale, "/")} className="flex items-center gap-2.5 group">
          <Logo className="h-7 w-7 transition-transform group-hover:rotate-12" />
          <span className="font-display text-[15px] font-semibold tracking-tight">
            SUI<span className="text-accent">VIZ</span>
          </span>
        </Link>

        <nav className="flex items-center gap-1">
          {links.map((l) => {
            const active = pathname === l.href;
            return (
              <Link
                key={l.href}
                href={l.href}
                className={cn(
                  "px-3 py-1.5 rounded-md text-sm transition-colors",
                  active
                    ? "text-ink bg-surface"
                    : "text-muted hover:text-ink hover:bg-surface-soft",
                )}
              >
                {l.label}
              </Link>
            );
          })}
          <div className="ml-2 flex items-center gap-1">
            <LangToggle locale={locale} />
            <ThemeToggle />
          </div>
        </nav>
      </div>
    </header>
  );
}

function Logo({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 28 28"
      className={className}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <linearGradient id="suiviz-grad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#82d8ff" />
          <stop offset="100%" stopColor="#1e8af0" />
        </linearGradient>
      </defs>
      <circle cx="14" cy="14" r="12" stroke="url(#suiviz-grad)" strokeWidth="1.5" />
      <path
        d="M14 4.5C8.5 8.5 6 11.5 6 15.2c0 4.4 3.6 8 8 8s8-3.6 8-8c0-3.7-2.5-6.7-8-10.7Z"
        fill="url(#suiviz-grad)"
        opacity="0.92"
      />
      <circle cx="14" cy="16" r="2.2" fill="var(--bg)" />
    </svg>
  );
}
