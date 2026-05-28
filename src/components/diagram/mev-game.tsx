"use client";

import { useMemo, useState } from "react";
import { Reorder, motion } from "framer-motion";
import { cn } from "@/lib/utils";
import type { Locale } from "@/i18n/locale";

/* Sandwich-attack ordering game.
   The victim places a market buy. An adversary can place "front" and "back"
   orders. The order the validator/consensus picks decides how much the
   victim is squeezed. */

type Op = {
  id: string;
  who: "front" | "victim" | "back";
  side: "buy" | "sell";
  qty: number;
  label: { ko: string; en: string };
};

const OPS: Op[] = [
  {
    id: "front",
    who: "front",
    side: "buy",
    qty: 4000,
    label: { ko: "공격자 매수 4 000", en: "Attacker buy 4 000" },
  },
  {
    id: "victim",
    who: "victim",
    side: "buy",
    qty: 5000,
    label: { ko: "피해자 매수 5 000", en: "Victim buy 5 000" },
  },
  {
    id: "back",
    who: "back",
    side: "sell",
    qty: 4000,
    label: { ko: "공격자 매도 4 000", en: "Attacker sell 4 000" },
  },
];

/* Asks at each tick. Cumulative depth so we can simulate any walk. */
const ASKS = [
  { price: 4.93, qty: 1500 },
  { price: 4.94, qty: 1800 },
  { price: 4.95, qty: 2200 },
  { price: 4.96, qty: 2800 },
  { price: 4.97, qty: 3500 },
  { price: 4.98, qty: 5200 },
  { price: 4.99, qty: 7000 },
];

type State = { remainingAsks: { price: number; qty: number }[] };

function fillBuy(state: State, qty: number): { cost: number; avg: number; state: State } {
  let remaining = qty;
  let cost = 0;
  const next = state.remainingAsks.map((a) => ({ ...a }));
  for (const a of next) {
    if (remaining <= 0) break;
    const take = Math.min(remaining, a.qty);
    cost += take * a.price;
    a.qty -= take;
    remaining -= take;
  }
  const filled = qty - remaining;
  return { cost, avg: filled ? cost / filled : 0, state: { remainingAsks: next } };
}

function simulate(order: Op[]): {
  outcomes: { id: string; avg: number; cost: number }[];
  attackerProfit: number;
  victimSlippage: number;
} {
  let state: State = { remainingAsks: ASKS.map((a) => ({ ...a })) };
  // Asks consumed via buys reduce supply; sells could refill on a real CLOB
  // but for simplicity sells go against bids we model as inverse of asks.
  const outcomes: { id: string; avg: number; cost: number }[] = [];

  // Simple twist: attacker's later sell recovers liquidity, raising the next
  // buyer's average price further down the book. We model that by NOT
  // refilling asks (since sell offloads to bid book), then approximate the
  // attacker's exit by selling at the resulting top-of-book ~mid.
  let attackerFrontBuyCost = 0;
  let attackerFrontFilled = 0;
  let attackerBackSellRev = 0;
  let attackerBackSold = 0;

  for (const op of order) {
    if (op.side === "buy") {
      const r = fillBuy(state, op.qty);
      outcomes.push({ id: op.id, avg: r.avg, cost: r.cost });
      state = r.state;
      if (op.who === "front") {
        attackerFrontBuyCost += r.cost;
        attackerFrontFilled += op.qty;
      }
    } else {
      // sell side: approximate by selling at current top-of-book ask minus 1 tick
      // (i.e., the bid side roughly equal to ask - tick_size)
      const topAsk = state.remainingAsks.find((a) => a.qty > 0)?.price ?? 4.93;
      const sellPrice = Math.max(4.86, topAsk - 0.01);
      const rev = op.qty * sellPrice;
      outcomes.push({ id: op.id, avg: sellPrice, cost: rev });
      if (op.who === "back") {
        attackerBackSellRev += rev;
        attackerBackSold += op.qty;
      }
    }
  }

  const attackerProfit =
    attackerBackSellRev - attackerFrontBuyCost; // qty front == back
  const victim = outcomes.find((o) => o.id === "victim");
  // Honest avg for victim alone:
  const honestState = { remainingAsks: ASKS.map((a) => ({ ...a })) };
  const honestVictim = fillBuy(honestState, 5000);
  const victimSlippage =
    victim && honestVictim.avg ? victim.avg - honestVictim.avg : 0;

  return { outcomes, attackerProfit, victimSlippage };
}

export function MevGame({ locale = "ko" }: { locale?: Locale }) {
  const [order, setOrder] = useState<Op[]>(OPS);
  const [showHonest, setShowHonest] = useState(false);

  const sim = useMemo(() => simulate(order), [order]);
  const honestSim = useMemo(
    () => simulate([OPS[1]]), // victim alone, no attacker
    [],
  );
  const victimNow = sim.outcomes.find((o) => o.id === "victim");
  const victimHonest = honestSim.outcomes.find((o) => o.id === "victim");

  const L =
    locale === "ko"
      ? {
          header: "MEV 게임 · 공격자가 피해자를 어떻게 끼우나",
          hint: "드래그해 순서를 바꿔보세요",
          reset: "정직한 순서로",
          attack: "샌드위치 순서로",
          summary: "결과",
          victimAvg: "피해자 평균 체결가",
          honestAvg: "정직한 시나리오",
          slippage: "피해자 슬리피지",
          profit: "공격자 수익",
          who: { front: "Attacker FRONT", victim: "Victim", back: "Attacker BACK" },
        }
      : {
          header: "MEV game, how an attacker sandwiches a victim",
          hint: "Drag to reorder",
          reset: "Honest order",
          attack: "Sandwich order",
          summary: "Outcome",
          victimAvg: "Victim avg fill",
          honestAvg: "Honest scenario",
          slippage: "Victim slippage",
          profit: "Attacker profit",
          who: { front: "Attacker FRONT", victim: "Victim", back: "Attacker BACK" },
        };

  const honest = [OPS[1]];
  const sandwich = OPS;

  return (
    <div className="not-prose my-8 rounded-2xl border border-line bg-surface-soft overflow-hidden">
      <div className="px-5 py-3 border-b border-line flex items-center justify-between flex-wrap gap-2">
        <div className="text-xs font-mono uppercase tracking-wider text-muted">
          {L.header}
        </div>
        <div className="flex gap-1">
          <button
            onClick={() => setOrder(sandwich)}
            className="text-[11px] font-mono px-2 py-0.5 rounded border border-bad-border bg-bad-bg text-bad"
          >
            {L.attack}
          </button>
          <button
            onClick={() => setOrder(honest)}
            className="text-[11px] font-mono px-2 py-0.5 rounded border border-good-border bg-good-bg text-good"
          >
            {L.reset}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-5">
        <div className="md:col-span-3 p-5 border-b md:border-b-0 md:border-r border-line">
          <div className="text-[11px] font-mono uppercase text-muted mb-2">
            {L.hint}
          </div>
          <Reorder.Group
            axis="y"
            values={order}
            onReorder={setOrder}
            className="space-y-2"
          >
            {order.map((op, i) => {
              const outcome = sim.outcomes[i];
              const tone =
                op.who === "victim"
                  ? "var(--accent)"
                  : op.who === "front"
                    ? "var(--bad)"
                    : "var(--warm)";
              return (
                <Reorder.Item
                  key={op.id}
                  value={op}
                  className="cursor-grab active:cursor-grabbing"
                >
                  <div
                    className="rounded-lg border p-3"
                    style={{
                      background: `color-mix(in srgb, ${tone} 6%, var(--bg))`,
                      borderColor: `color-mix(in srgb, ${tone} 40%, transparent)`,
                    }}
                  >
                    <div className="flex items-baseline justify-between gap-3 flex-wrap">
                      <div className="flex items-center gap-2">
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ background: tone }}
                        />
                        <span
                          className="text-[12.5px] font-mono"
                          style={{ color: tone }}
                        >
                          {L.who[op.who]}
                        </span>
                      </div>
                      <div className="text-[11px] font-mono text-muted">
                        {op.side} {op.qty.toLocaleString()}
                      </div>
                    </div>
                    {outcome && (
                      <div className="mt-1.5 text-[11px] font-mono text-inkSoft">
                        {locale === "ko" ? "체결가" : "filled at"}{" "}
                        <span className="text-ink">${outcome.avg.toFixed(4)}</span>
                      </div>
                    )}
                  </div>
                </Reorder.Item>
              );
            })}
          </Reorder.Group>
        </div>

        <div className="md:col-span-2 p-5 bg-bg space-y-3">
          <div className="text-[11px] font-mono uppercase text-muted">
            {L.summary}
          </div>

          <Stat
            label={L.honestAvg}
            value={"$" + (victimHonest?.avg.toFixed(4) ?? "—")}
            tone="var(--good)"
          />
          <Stat
            label={L.victimAvg}
            value={"$" + (victimNow?.avg.toFixed(4) ?? "—")}
            tone="var(--accent)"
          />
          <Stat
            label={L.slippage}
            value={
              sim.victimSlippage >= 0
                ? "+$" + sim.victimSlippage.toFixed(4)
                : "$" + sim.victimSlippage.toFixed(4)
            }
            tone={sim.victimSlippage > 0.001 ? "var(--bad)" : "var(--muted)"}
          />
          <div className="pt-3 mt-3 border-t border-line">
            <Stat
              label={L.profit}
              value={
                (sim.attackerProfit >= 0 ? "+" : "−") +
                "$" +
                Math.abs(sim.attackerProfit).toFixed(2)
              }
              tone={sim.attackerProfit > 0.01 ? "var(--bad)" : "var(--muted)"}
              big
            />
          </div>
        </div>
      </div>
    </div>
  );
}

function Stat({
  label,
  value,
  tone,
  big,
}: {
  label: string;
  value: string;
  tone: string;
  big?: boolean;
}) {
  return (
    <div>
      <div className="text-[11px] font-mono uppercase text-muted">{label}</div>
      <motion.div
        key={value}
        initial={{ opacity: 0, y: 2 }}
        animate={{ opacity: 1, y: 0 }}
        className={cn(
          "font-mono tabular-nums",
          big ? "text-2xl font-display font-semibold" : "text-[14px]",
        )}
        style={{ color: tone }}
      >
        {value}
      </motion.div>
    </div>
  );
}
