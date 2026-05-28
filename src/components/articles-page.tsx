import Link from "next/link";
import {
  topicsByCategory,
  categoryLabel,
  categoryAccent,
  categoryOrder,
  type Topic,
} from "@/lib/topics";
import { dict } from "@/i18n/dict";
import { prefix, type Locale } from "@/i18n/locale";
import { ArticleThumb } from "@/components/article-thumb";

export function ArticlesPage({ locale }: { locale: Locale }) {
  const d = dict(locale);
  const grouped = topicsByCategory();
  const totalPublished = Object.values(grouped).reduce(
    (s, ts) => s + ts.length,
    0,
  );

  return (
    <div className="pt-28 pb-24 mx-auto max-w-6xl px-6 relative">
      <div className="absolute inset-0 dot-grid pointer-events-none" aria-hidden />

      <div className="relative">
        <p className="text-sm text-accent font-mono uppercase tracking-wider mb-2">
          {locale === "ko" ? "글 목록" : "Articles"}
        </p>
        <h1 className="font-display text-4xl md:text-5xl font-semibold tracking-tight text-ink mb-3">
          {d.articles.title}
        </h1>
        <p className="text-lg text-muted max-w-2xl mb-3 leading-relaxed">
          {d.articles.sub}
        </p>
        <p className="text-sm text-muted font-mono mb-12">
          {locale === "ko"
            ? `${totalPublished} 발행됨 · 0 예정`
            : `${totalPublished} published · 0 upcoming`}
        </p>
      </div>

      <div className="relative space-y-14">
        {categoryOrder.map((cat) => {
          const items = grouped[cat];
          if (items.length === 0) return null;
          return (
            <Section
              key={cat}
              locale={locale}
              label={categoryLabel[cat][locale]}
              accent={categoryAccent[cat]}
              items={items}
            />
          );
        })}
      </div>
    </div>
  );
}

function Section({
  locale,
  label,
  accent,
  items,
}: {
  locale: Locale;
  label: string;
  accent: string;
  items: Topic[];
}) {
  return (
    <section>
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-3">
          <span
            className="inline-block h-5 w-1 rounded-sm"
            style={{ background: accent }}
            aria-hidden
          />
          <h2 className="font-display text-lg font-semibold text-ink">{label}</h2>
        </div>
        <span
          className="text-[11px] font-mono rounded px-1.5 py-0.5"
          style={{ color: accent, borderColor: accent, border: "1px solid" }}
        >
          {items.length}
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {items.map((t) => (
          <ArticleCard key={t.slug} topic={t} locale={locale} accent={accent} />
        ))}
      </div>
    </section>
  );
}

function ArticleCard({
  topic,
  locale,
  accent,
}: {
  topic: Topic;
  locale: Locale;
  accent: string;
}) {
  return (
    <Link
      href={prefix(locale, topic.slug)}
      className="group flex rounded-xl border border-line bg-bg overflow-hidden hover:border-accent transition-all hover:-translate-y-0.5"
      style={{ ["--accent" as string]: accent }}
    >
      <div
        className="w-24 flex-none border-r border-line"
        style={{ background: `color-mix(in srgb, ${accent} 6%, var(--surface))` }}
      >
        <ArticleThumb kind={topic.thumb} />
      </div>
      <div className="flex-1 p-4 flex flex-col">
        <h3 className="text-ink font-semibold text-[15px] leading-snug mb-1 group-hover:text-accent transition-colors">
          {topic.title[locale]}
        </h3>
        <p className="text-[12.5px] text-muted leading-relaxed line-clamp-2 mb-3">
          {topic.blurb[locale]}
        </p>
        <div className="mt-auto flex items-baseline justify-between">
          <span className="text-[11px] font-mono text-muted">
            {topic.reading[locale]}
          </span>
          <span
            className="text-[11px] font-mono opacity-0 group-hover:opacity-100 transition-opacity"
            style={{ color: accent }}
          >
            {locale === "ko" ? "읽기 →" : "Read →"}
          </span>
        </div>
      </div>
    </Link>
  );
}
