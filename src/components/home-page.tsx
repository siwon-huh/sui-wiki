import Link from "next/link";
import { TopicGrid } from "@/components/topic-grid";
import { HeroGraphic } from "@/components/hero-graphic";
import { dict } from "@/i18n/dict";
import { prefix, type Locale } from "@/i18n/locale";

export function HomePage({ locale }: { locale: Locale }) {
  const d = dict(locale);
  return (
    <>
      <section className="relative overflow-hidden pt-32 pb-20">
        <div className="absolute inset-0 bg-radial-fade pointer-events-none" />
        <div className="absolute inset-0 dot-grid opacity-40 pointer-events-none" />

        <div className="relative mx-auto max-w-5xl px-6 text-center">
          <div className="inline-flex items-center gap-2 text-[11px] font-mono uppercase tracking-wider px-3 py-1 rounded-full border border-line bg-surface-soft text-muted mb-6">
            <span className="h-1.5 w-1.5 rounded-full bg-good animate-pulse" />
            <span>{d.home.badge}</span>
          </div>

          <h1 className="font-display text-5xl md:text-7xl font-semibold tracking-tight leading-[1.05] mb-6 text-ink">
            {d.home.titleA} <br />
            <span className="gradient-text">{d.home.titleB}</span>
          </h1>

          <p className="text-lg md:text-xl text-muted max-w-2xl mx-auto leading-relaxed mb-8">
            {d.home.sub}
          </p>

          <div className="flex items-center justify-center gap-3 mb-12 flex-wrap">
            <Link
              href={prefix(locale, "/life-of-a-transaction")}
              className="px-5 py-2.5 rounded-lg bg-accent hover:bg-accent2 text-white font-medium transition-colors"
            >
              {d.home.start} →
            </Link>
            <Link
              href={prefix(locale, "/articles")}
              className="px-5 py-2.5 rounded-lg border border-line hover:border-muted text-ink transition-colors"
            >
              {d.home.allTopics}
            </Link>
          </div>

          <HeroGraphic locale={locale} />
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-6 pb-16">
        <div className="flex items-baseline justify-between mb-6">
          <h2 className="font-display text-2xl font-semibold text-ink">
            {d.home.chapters}
          </h2>
          <span className="text-sm text-muted font-mono">{d.home.chapterCount}</span>
        </div>
        <TopicGrid locale={locale} />
      </section>

      <section className="mx-auto max-w-6xl px-6 py-16">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Stat value={d.home.statLatency} label={locale === "ko" ? "합의 지연 (중앙값)" : "Median consensus latency"} note={d.home.statLatencyNote} />
          <Stat value={d.home.statTps}     label={locale === "ko" ? "관측 최대 처리량"   : "Peak observed throughput"}    note={d.home.statTpsNote} />
          <Stat value={d.home.statTx}      label={locale === "ko" ? "일반 사용자 트랜잭션" : "Typical user transaction"}   note={d.home.statTxNote} />
        </div>
      </section>

      <section className="mx-auto max-w-4xl px-6 py-16 text-center">
        <h2 className="font-display text-3xl font-semibold text-ink mb-3">
          {d.home.whyTitle}
        </h2>
        <p className="text-muted text-lg leading-relaxed">{d.home.why}</p>
      </section>
    </>
  );
}

function Stat({ value, label, note }: { value: string; label: string; note: string }) {
  return (
    <div className="rounded-xl border border-line bg-surface-soft p-6 text-center">
      <div className="font-display text-3xl md:text-4xl text-ink font-semibold mb-1 tabular-nums">
        {value}
      </div>
      <div className="text-sm text-inkSoft mb-1">{label}</div>
      <div className="text-[11px] font-mono text-muted">{note}</div>
    </div>
  );
}
