"use client";

import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import type { Locale } from "@/i18n/locale";

type Level = { price: number; qty: number };

// SUI/USDC 호가창의 작은 합성 스냅샷
const BIDS: Level[] = [
  { price: 4.92, qty: 1200 },
  { price: 4.91, qty: 2400 },
  { price: 4.90, qty: 1800 },
  { price: 4.89, qty: 3200 },
  { price: 4.88, qty: 2700 },
  { price: 4.87, qty: 4100 },
  { price: 4.86, qty: 5200 },
];

const ASKS: Level[] = [
  { price: 4.93, qty: 900 },
  { price: 4.94, qty: 1700 },
  { price: 4.95, qty: 2100 },
  { price: 4.96, qty: 2600 },
  { price: 4.97, qty: 3300 },
  { price: 4.98, qty: 4400 },
  { price: 4.99, qty: 5100 },
];

const MAX_QTY = Math.max(
  ...BIDS.map((b) => b.qty),
  ...ASKS.map((a) => a.qty),
);

type FillResult = {
  fills: { price: number; qty: number }[];
  totalBase: number;
  totalQuote: number;
  vwap: number;
  unfilled: number;
};

function simulate(orderQty: number, priceCap: number): FillResult {
  let remaining = orderQty;
  const fills: { price: number; qty: number }[] = [];
  let totalBase = 0;
  let totalQuote = 0;
  for (const ask of ASKS) {
    if (remaining <= 0) break;
    if (ask.price > priceCap) break;
    const take = Math.min(remaining, ask.qty);
    fills.push({ price: ask.price, qty: take });
    totalBase += take;
    totalQuote += take * ask.price;
    remaining -= take;
  }
  return {
    fills,
    totalBase,
    totalQuote,
    vwap: totalBase ? totalQuote / totalBase : 0,
    unfilled: remaining,
  };
}

export function OrderBook({ locale = "ko" }: { locale?: Locale }) {
  const [orderQty, setOrderQty] = useState(5000);
  const [priceCap, setPriceCap] = useState(4.96);

  const result = useMemo(
    () => simulate(orderQty, priceCap),
    [orderQty, priceCap],
  );

  // 채워질 ask 가격 set
  const filledPrices = new Set(result.fills.map((f) => f.price));

  const L =
    locale === "ko"
      ? {
          header: "SUI/USDC 호가창 · 시장가 매수 시뮬레이션",
          bid: "매수",
          ask: "매도",
          price: "가격",
          qty: "수량",
          spread: "스프레드",
          mid: "중간가",
          orderQty: "매수 수량 (SUI)",
          priceCap: "가격 상한 (USDC)",
          fillsHeader: "체결 내역",
          empty: "체결 없음",
          summaryHeader: "체결 요약",
          totalBase: "받은 SUI",
          totalQuote: "지불 USDC",
          vwap: "평균 체결가",
          unfilled: "미체결",
          allFilled: "전량 체결",
        }
      : {
          header: "SUI/USDC order book · market buy simulation",
          bid: "Bid",
          ask: "Ask",
          price: "Price",
          qty: "Size",
          spread: "Spread",
          mid: "Mid",
          orderQty: "Order size (SUI)",
          priceCap: "Price cap (USDC)",
          fillsHeader: "Fills",
          empty: "No fills",
          summaryHeader: "Fill summary",
          totalBase: "SUI received",
          totalQuote: "USDC paid",
          vwap: "VWAP",
          unfilled: "Unfilled",
          allFilled: "Fully filled",
        };

  const bestBid = BIDS[0].price;
  const bestAsk = ASKS[0].price;
  const spread = bestAsk - bestBid;
  const mid = (bestAsk + bestBid) / 2;

  return (
    <div className="not-prose my-8 rounded-2xl border border-line bg-surface-soft overflow-hidden">
      <div className="px-5 py-3 border-b border-line">
        <div className="text-xs font-mono uppercase tracking-wider text-muted">
          {L.header}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-5">
        {/* Order book */}
        <div className="md:col-span-3 p-4 border-b md:border-b-0 md:border-r border-line">
          <div className="grid grid-cols-2 gap-2">
            {/* Bids */}
            <div>
              <div className="flex items-baseline justify-between px-2 py-1 text-[11px] font-mono text-muted">
                <span>{L.qty}</span>
                <span style={{ color: "var(--good)" }}>{L.bid}</span>
              </div>
              {BIDS.map((b) => (
                <div
                  key={b.price}
                  className="relative h-7 flex items-center justify-between px-2 text-[12px] font-mono"
                >
                  <div
                    className="absolute right-0 top-0 bottom-0"
                    style={{
                      width: `${(b.qty / MAX_QTY) * 100}%`,
                      background: "var(--good-bg)",
                    }}
                  />
                  <span className="relative text-muted">{b.qty.toLocaleString()}</span>
                  <span className="relative" style={{ color: "var(--good)" }}>
                    {b.price.toFixed(2)}
                  </span>
                </div>
              ))}
            </div>

            {/* Asks */}
            <div>
              <div className="flex items-baseline justify-between px-2 py-1 text-[11px] font-mono text-muted">
                <span style={{ color: "var(--bad)" }}>{L.ask}</span>
                <span>{L.qty}</span>
              </div>
              {ASKS.map((a) => {
                const filled = filledPrices.has(a.price);
                const fillAmt = result.fills.find((f) => f.price === a.price)?.qty ?? 0;
                return (
                  <motion.div
                    key={a.price}
                    className="relative h-7 flex items-center justify-between px-2 text-[12px] font-mono"
                    animate={{ scale: filled ? [1, 1.02, 1] : 1 }}
                    transition={{ duration: 0.3 }}
                  >
                    <div
                      className="absolute left-0 top-0 bottom-0"
                      style={{
                        width: `${(a.qty / MAX_QTY) * 100}%`,
                        background: "var(--bad-bg)",
                      }}
                    />
                    {filled && (
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${(fillAmt / MAX_QTY) * 100}%` }}
                        transition={{ duration: 0.4 }}
                        className="absolute left-0 top-0 bottom-0"
                        style={{
                          background: "var(--accent)",
                          opacity: 0.6,
                        }}
                      />
                    )}
                    <span className="relative" style={{ color: "var(--bad)" }}>
                      {a.price.toFixed(2)}
                    </span>
                    <span className="relative text-muted">{a.qty.toLocaleString()}</span>
                  </motion.div>
                );
              })}
            </div>
          </div>

          <div className="mt-3 pt-3 border-t border-line flex items-baseline justify-between text-[11px] font-mono text-muted">
            <span>
              {L.mid} <span className="text-ink">{mid.toFixed(3)}</span>
            </span>
            <span>
              {L.spread} <span className="text-ink">{spread.toFixed(3)}</span>
            </span>
          </div>
        </div>

        {/* Controls + summary */}
        <div className="md:col-span-2 p-5 space-y-5">
          <Slider
            label={L.orderQty}
            sub={`${orderQty.toLocaleString()} SUI`}
            value={orderQty}
            min={500}
            max={20000}
            step={100}
            onChange={setOrderQty}
            color="var(--accent)"
          />
          <Slider
            label={L.priceCap}
            sub={`$${priceCap.toFixed(2)}`}
            value={Math.round(priceCap * 100)}
            min={Math.round(bestAsk * 100)}
            max={Math.round(ASKS[ASKS.length - 1].price * 100)}
            step={1}
            onChange={(v) => setPriceCap(v / 100)}
            color="var(--warm)"
          />

          <div className="pt-4 border-t border-line">
            <div className="text-[11px] font-mono uppercase text-muted mb-2">
              {L.summaryHeader}
            </div>

            <div className="space-y-1.5 mb-3">
              {result.fills.length === 0 ? (
                <div className="text-[12px] text-muted font-mono">{L.empty}</div>
              ) : (
                result.fills.map((f, i) => (
                  <motion.div
                    key={`${f.price}-${i}`}
                    initial={{ opacity: 0, x: -4 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.04 }}
                    className="flex items-baseline justify-between text-[11px] font-mono"
                  >
                    <span className="text-muted">
                      {f.qty.toLocaleString()} @ {f.price.toFixed(2)}
                    </span>
                    <span className="text-ink">
                      ${(f.qty * f.price).toFixed(2)}
                    </span>
                  </motion.div>
                ))
              )}
            </div>

            <Row label={L.totalBase} value={`${result.totalBase.toLocaleString()} SUI`} />
            <Row label={L.totalQuote} value={`$${result.totalQuote.toFixed(2)}`} />
            <Row
              label={L.vwap}
              value={result.vwap ? `$${result.vwap.toFixed(4)}` : "—"}
              accent
            />
            <Row
              label={L.unfilled}
              value={
                result.unfilled > 0
                  ? `${result.unfilled.toLocaleString()} SUI`
                  : L.allFilled
              }
              good={result.unfilled === 0}
              warn={result.unfilled > 0}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

function Slider({
  label,
  sub,
  value,
  min,
  max,
  step,
  onChange,
  color,
}: {
  label: string;
  sub: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (v: number) => void;
  color: string;
}) {
  return (
    <div>
      <div className="flex items-baseline justify-between mb-1.5">
        <label className="text-sm text-ink">{label}</label>
        <span className="text-[11px] font-mono text-muted">{sub}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-current"
        style={{ color }}
      />
    </div>
  );
}

function Row({
  label,
  value,
  accent,
  good,
  warn,
}: {
  label: string;
  value: string;
  accent?: boolean;
  good?: boolean;
  warn?: boolean;
}) {
  return (
    <div className="flex items-baseline justify-between py-1 border-b border-line-soft last:border-0">
      <span className="text-[11px] font-mono text-muted">{label}</span>
      <span
        className="font-mono text-[12px] tabular-nums"
        style={{
          color: accent
            ? "var(--accent)"
            : good
              ? "var(--good)"
              : warn
                ? "var(--warm)"
                : "var(--ink)",
        }}
      >
        {value}
      </span>
    </div>
  );
}
