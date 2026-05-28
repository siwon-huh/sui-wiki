"use client";

import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import type { Locale } from "@/i18n/locale";

/* Validator gas-price quote board.
   - 12 validators (visualization scale, real network has ~100)
   - Each has a stake and a quote (MIST/u)
   - Sort by quote ascending, accumulate stake, RGP = quote at which cumulative
     stake crosses (total - f), i.e. the cheapest price the top (total - f) of
     stake will accept = highest of the cheapest (total - f) quotes
   - Equivalent: drop the f most expensive stake-weighted quotes, take max of
     the remainder.

   We draw stake-weighted columns sorted by quote, with the RGP cut line. */

type V = {
  id: string;
  stake: number;
  quote: number; // MIST/u
};

const INITIAL: V[] = [
  { id: "v1",  stake: 14, quote: 600 },
  { id: "v2",  stake: 12, quote: 650 },
  { id: "v3",  stake: 12, quote: 700 },
  { id: "v4",  stake: 11, quote: 700 },
  { id: "v5",  stake: 10, quote: 750 },
  { id: "v6",  stake:  9, quote: 750 },
  { id: "v7",  stake:  9, quote: 800 },
  { id: "v8",  stake:  8, quote: 850 },
  { id: "v9",  stake:  6, quote: 900 },
  { id: "v10", stake:  4, quote: 1100 },
  { id: "v11", stake:  3, quote: 1500 },
  { id: "v12", stake:  2, quote: 2000 },
];

/* Algorithm:
   total stake = 100. f = (total - 1) / 3 = 33.
   Sort validators ascending by quote. Walk through them, accumulating stake.
   RGP = highest quote whose cumulative stake reaches (total - f) = 67. */

function computeRgp(vs: V[]) {
  const total = vs.reduce((s, v) => s + v.stake, 0);
  const f = Math.floor((total - 1) / 3);
  const need = total - f; // 2f+1 worth of stake (the cheapest portion)
  const sorted = [...vs].sort((a, b) => a.quote - b.quote);
  let acc = 0;
  let rgp = 0;
  let cutIndex = -1;
  for (let i = 0; i < sorted.length; i++) {
    acc += sorted[i].stake;
    if (acc >= need) {
      rgp = sorted[i].quote;
      cutIndex = i;
      break;
    }
  }
  return { rgp, sorted, cutIndex, total, f, need };
}

export function QuoteBoard({ locale = "ko" }: { locale?: Locale }) {
  const [vs, setVs] = useState<V[]>(INITIAL);
  const result = useMemo(() => computeRgp(vs), [vs]);

  function adjust(id: string, delta: number) {
    setVs((cur) =>
      cur.map((v) =>
        v.id === id
          ? { ...v, quote: Math.max(300, Math.min(3000, v.quote + delta)) }
          : v,
      ),
    );
  }

  function reset() {
    setVs(INITIAL);
  }

  const L =
    locale === "ko"
      ? {
          header: "검증자 견적 보드 · 2f+1 가중 RGP",
          tip: "각 검증자의 견적을 +/-로 조절하세요",
          rgp: "이번 에폭 RGP",
          mistPerUnit: "MIST/u",
          stakeAccepted: "RGP 이하 stake",
          stakeExcluded: "최상위 비싼 stake (무시됨)",
          col_quote: "견적",
          col_stake: "stake",
          reset: "초기화",
          explain:
            "RGP는 ‘가장 싼 견적부터 stake를 누적해서 2f+1(= total − f)을 채우는 지점의 견적’입니다. 그 위 견적은 ‘비싼 1/3’이므로 RGP 결정에서 무시됩니다.",
        }
      : {
          header: "Validator quote board · 2f+1 weighted RGP",
          tip: "Adjust each validator's quote with +/-",
          rgp: "Epoch RGP",
          mistPerUnit: "MIST/u",
          stakeAccepted: "Stake at or under RGP",
          stakeExcluded: "Excluded expensive third",
          col_quote: "Quote",
          col_stake: "Stake",
          reset: "Reset",
          explain:
            "RGP is the quote at which cumulative stake from the cheapest side reaches 2f+1 (= total − f). Quotes above it are the expensive third and don't influence RGP.",
        };

  return (
    <div className="not-prose my-8 rounded-2xl border border-line bg-surface-soft overflow-hidden">
      <div className="px-5 py-3 border-b border-line flex items-center justify-between flex-wrap gap-2">
        <div className="text-xs font-mono uppercase tracking-wider text-muted">
          {L.header}
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-mono text-muted">{L.tip}</span>
          <button
            onClick={reset}
            className="text-[11px] font-mono px-2 py-0.5 rounded border border-line text-muted hover:text-ink"
          >
            {L.reset}
          </button>
        </div>
      </div>

      {/* RGP display */}
      <div className="px-5 py-5 border-b border-line flex items-baseline justify-between flex-wrap gap-3">
        <div>
          <div className="text-[11px] font-mono uppercase text-muted">{L.rgp}</div>
          <motion.div
            key={result.rgp}
            initial={{ y: 4, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            className="font-display text-3xl font-semibold tabular-nums"
            style={{ color: "var(--accent)" }}
          >
            {result.rgp} <span className="text-base text-muted font-mono">{L.mistPerUnit}</span>
          </motion.div>
        </div>
        <div className="text-[11px] font-mono text-muted text-right">
          <div>
            {L.stakeAccepted}: <span className="text-good">{result.need}</span>
          </div>
          <div>
            {L.stakeExcluded}: <span className="text-muted">{result.f}</span>
          </div>
        </div>
      </div>

      {/* Sorted bar chart */}
      <div className="px-5 py-5">
        <div className="grid grid-cols-12 gap-1 items-end" style={{ height: 180 }}>
          {result.sorted.map((v, i) => {
            const tone =
              i < result.cutIndex
                ? "var(--good)"
                : i === result.cutIndex
                  ? "var(--accent)"
                  : "var(--muted)";
            const opacity = i <= result.cutIndex ? 1 : 0.4;
            // Bar height encodes stake (column width). For quote, also vary height by quote magnitude.
            const stakeHeight = (v.stake / 14) * 110 + 40;
            return (
              <div key={v.id} className="flex flex-col items-center">
                <div className="text-[10px] font-mono mb-1 tabular-nums" style={{ color: tone }}>
                  {v.quote}
                </div>
                <motion.div
                  layout
                  animate={{ height: stakeHeight, opacity }}
                  className="w-full rounded-t-sm"
                  style={{ background: tone }}
                />
                <div className="text-[10px] font-mono text-muted mt-1">
                  {v.stake}
                </div>
              </div>
            );
          })}
        </div>

        {/* Per-validator controls */}
        <div className="mt-4 grid grid-cols-3 sm:grid-cols-6 lg:grid-cols-12 gap-1">
          {result.sorted.map((v) => (
            <div key={v.id} className="flex flex-col items-stretch rounded border border-line bg-bg p-1">
              <div className="text-[10px] font-mono text-muted text-center mb-0.5">{v.id}</div>
              <div className="flex items-center justify-between">
                <button
                  onClick={() => adjust(v.id, -50)}
                  className="text-[11px] text-muted hover:text-bad font-mono"
                  aria-label="quote down"
                >
                  −
                </button>
                <span className="text-[10px] font-mono text-ink tabular-nums">
                  {v.quote}
                </span>
                <button
                  onClick={() => adjust(v.id, +50)}
                  className="text-[11px] text-muted hover:text-accent font-mono"
                  aria-label="quote up"
                >
                  +
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="px-5 pb-4 text-[12px] text-muted leading-relaxed">
        {L.explain}
      </div>
    </div>
  );
}
