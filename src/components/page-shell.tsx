import Link from "next/link";
import { topics, categoryLabel, categoryColor } from "@/lib/topics";
import { cn } from "@/lib/utils";
import { ReactNode } from "react";
import { dict } from "@/i18n/dict";
import { prefix, type Locale } from "@/i18n/locale";

type Props = {
  locale: Locale;
  title: string;
  kicker: string;
  slug: string;
  reading: string;
  intro: ReactNode;
  children: ReactNode;
};

export function PageShell({
  locale,
  title,
  kicker,
  slug,
  reading,
  intro,
  children,
}: Props) {
  const d = dict(locale);
  const t = topics.find((x) => x.slug === slug);
  const idx = t ? topics.indexOf(t) : -1;
  const prev = idx > 0 ? topics[idx - 1] : null;
  const next = idx < topics.length - 1 && idx >= 0 ? topics[idx + 1] : null;

  return (
    <article className="pt-28 pb-24">
      <div className="mx-auto max-w-3xl px-6">
        <Link
          href={prefix(locale, "/articles")}
          className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink transition-colors mb-8"
        >
          <span>←</span> {d.shell.backToArticles}
        </Link>
        {t && (
          <div
            className={cn(
              "inline-flex items-center gap-2 text-[11px] font-mono uppercase tracking-wider px-2 py-1 rounded-md border mb-4",
              categoryColor[t.category],
            )}
          >
            <span>{categoryLabel[t.category][locale]}</span>
            <span className="opacity-50">/</span>
            <span>{d.shell.readingTime(reading)}</span>
          </div>
        )}
        <p className="text-sm text-accent font-mono uppercase tracking-wider mb-2">
          {kicker}
        </p>
        <h1 className="font-display text-4xl md:text-5xl font-semibold tracking-tight text-ink mb-6 leading-tight">
          {title}
        </h1>
        <div className="text-lg text-muted leading-relaxed mb-12 max-w-2xl">
          {intro}
        </div>
      </div>

      <div className="mx-auto max-w-3xl px-6 prose-suiviz">{children}</div>

      <div className="mx-auto max-w-3xl px-6 mt-20 pt-10 border-t border-line">
        <div className="grid grid-cols-2 gap-4">
          {prev ? (
            <Link
              href={prefix(locale, prev.slug)}
              className="group block rounded-lg border border-line bg-surface-soft p-4 hover:border-accent-border-strong hover:bg-surface transition-colors"
            >
              <div className="text-xs text-muted mb-1">← {d.shell.prev}</div>
              <div className="text-ink font-medium group-hover:text-accent transition-colors">
                {prev.title[locale]}
              </div>
            </Link>
          ) : (
            <div />
          )}
          {next ? (
            <Link
              href={prefix(locale, next.slug)}
              className="group block rounded-lg border border-line bg-surface-soft p-4 hover:border-accent-border-strong hover:bg-surface transition-colors text-right"
            >
              <div className="text-xs text-muted mb-1">{d.shell.next} →</div>
              <div className="text-ink font-medium group-hover:text-accent transition-colors">
                {next.title[locale]}
              </div>
            </Link>
          ) : (
            <div />
          )}
        </div>
      </div>
    </article>
  );
}
