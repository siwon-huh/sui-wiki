import Link from "next/link";
import { topics, categoryLabel, categoryColor } from "@/lib/topics";
import { cn } from "@/lib/utils";
import { prefix, type Locale } from "@/i18n/locale";
import { dict } from "@/i18n/dict";

export function TopicGrid({
  locale,
  exclude,
}: {
  locale: Locale;
  exclude?: string;
}) {
  const d = dict(locale);
  const list = exclude ? topics.filter((t) => t.slug !== exclude) : topics;
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
      {list.map((t) => (
        <Link
          key={t.slug}
          href={prefix(locale, t.slug)}
          className="group relative rounded-xl border border-line bg-surface-soft p-5 hover:border-accent-border-strong hover:bg-surface transition-all hover:-translate-y-0.5"
        >
          <div className="flex items-center justify-between mb-3">
            <span
              className={cn(
                "text-[10px] font-mono uppercase tracking-wider px-1.5 py-0.5 rounded border",
                categoryColor[t.category],
              )}
            >
              {categoryLabel[t.category][locale]}
            </span>
            <span className="text-[10px] font-mono text-muted">
              {d.shell.readingTime(t.reading[locale])}
            </span>
          </div>
          <h3 className="text-ink font-semibold text-base mb-1.5 group-hover:text-accent transition-colors">
            {t.title[locale]}
          </h3>
          <p className="text-[13px] text-muted leading-relaxed line-clamp-3">
            {t.blurb[locale]}
          </p>
          <div className="mt-4 text-[12px] text-accent font-medium opacity-0 group-hover:opacity-100 transition-opacity">
            {locale === "ko" ? "읽기 →" : "Read →"}
          </div>
        </Link>
      ))}
    </div>
  );
}
