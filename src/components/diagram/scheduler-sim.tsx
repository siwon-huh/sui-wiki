"use client";

import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import type { Locale } from "@/i18n/locale";

type ObjectRef = string;

type Tx = {
  id: string;
  reads: ObjectRef[];   // owned or immutable inputs
  writes: ObjectRef[];  // shared / mutated objects
  shared: ObjectRef[];  // any shared input forces consensus path
};

type Scenario = {
  id: string;
  label: { ko: string; en: string };
  txs: Tx[];
};

const SCENARIOS: Scenario[] = [
  {
    id: "trivial-parallel",
    label: { ko: "전송 4건 (서로 다른 코인)", en: "4 transfers (different coins)" },
    txs: [
      { id: "tx1", reads: ["coin_a"], writes: [], shared: [] },
      { id: "tx2", reads: ["coin_b"], writes: [], shared: [] },
      { id: "tx3", reads: ["coin_c"], writes: [], shared: [] },
      { id: "tx4", reads: ["coin_d"], writes: [], shared: [] },
    ],
  },
  {
    id: "shared-pool",
    label: { ko: "같은 풀에 스왑 4건", en: "4 swaps on the same pool" },
    txs: [
      { id: "tx1", reads: ["coin_a"], writes: ["pool"], shared: ["pool"] },
      { id: "tx2", reads: ["coin_b"], writes: ["pool"], shared: ["pool"] },
      { id: "tx3", reads: ["coin_c"], writes: ["pool"], shared: ["pool"] },
      { id: "tx4", reads: ["coin_d"], writes: ["pool"], shared: ["pool"] },
    ],
  },
  {
    id: "mixed",
    label: { ko: "혼합: 전송 + 다른 풀 스왑", en: "Mixed: transfers + swaps on different pools" },
    txs: [
      { id: "tx1", reads: ["coin_a"], writes: [], shared: [] },
      { id: "tx2", reads: ["coin_b"], writes: ["pool_x"], shared: ["pool_x"] },
      { id: "tx3", reads: ["coin_c"], writes: [], shared: [] },
      { id: "tx4", reads: ["coin_d"], writes: ["pool_y"], shared: ["pool_y"] },
      { id: "tx5", reads: ["coin_e"], writes: ["pool_x"], shared: ["pool_x"] },
    ],
  },
  {
    id: "df-collision",
    label: {
      ko: "공유 객체의 서로 다른 동적 필드",
      en: "Different dynamic fields of one shared object",
    },
    txs: [
      { id: "tx1", reads: ["coin_a"], writes: ["pool.df[t_4_92]"], shared: ["pool.df[t_4_92]"] },
      { id: "tx2", reads: ["coin_b"], writes: ["pool.df[t_4_93]"], shared: ["pool.df[t_4_93]"] },
      { id: "tx3", reads: ["coin_c"], writes: ["pool.df[t_4_92]"], shared: ["pool.df[t_4_92]"] },
      { id: "tx4", reads: ["coin_d"], writes: ["pool.df[t_4_94]"], shared: ["pool.df[t_4_94]"] },
    ],
  },
];

type Slot = { lane: number; group: number; path: "fast" | "consensus" };

function schedule(txs: Tx[]): Record<string, Slot> {
  // Greedy scheduler that mirrors Sui's:
  //   - fast path txs (no shared object) run in parallel up to lane width
  //   - consensus path txs serialize on each shared object they write
  const result: Record<string, Slot> = {};
  let group = 0;
  // Track each shared resource's last group index
  const lastUseGroup: Record<string, number> = {};

  // Fast lanes: simulate up to 4 cores
  const FAST_WIDTH = 4;
  const fastLaneClock = new Array(FAST_WIDTH).fill(0);

  for (const tx of txs) {
    if (tx.shared.length === 0) {
      // fast path: pick the earliest available lane
      let lane = 0;
      let best = fastLaneClock[0];
      for (let i = 1; i < FAST_WIDTH; i++) {
        if (fastLaneClock[i] < best) {
          best = fastLaneClock[i];
          lane = i;
        }
      }
      result[tx.id] = { lane, group: fastLaneClock[lane], path: "fast" };
      fastLaneClock[lane] += 1;
      group = Math.max(group, fastLaneClock[lane]);
      continue;
    }

    // consensus path: this tx must come after every previous user of the
    // shared resources it writes.
    let minGroup = 0;
    for (const r of tx.shared) {
      minGroup = Math.max(minGroup, (lastUseGroup[r] ?? -1) + 1);
    }
    result[tx.id] = { lane: 4, group: minGroup, path: "consensus" };
    for (const r of tx.shared) lastUseGroup[r] = minGroup;
    group = Math.max(group, minGroup + 1);
  }

  return result;
}

export function SchedulerSim({ locale = "ko" }: { locale?: Locale }) {
  const [scenarioId, setScenarioId] = useState<string>(SCENARIOS[2].id);
  const scenario = SCENARIOS.find((s) => s.id === scenarioId)!;

  const sched = useMemo(() => schedule(scenario.txs), [scenario]);
  const maxGroup = Math.max(0, ...Object.values(sched).map((s) => s.group)) + 1;

  const L =
    locale === "ko"
      ? {
          header: "병렬 실행 스케줄러 · 시나리오",
          fastLanes: "빠른 경로 (객체별 독립 코어)",
          consensus: "합의 경로 (공유 객체 직렬화)",
          step: "스텝",
          summary: "요약",
          fastCount: "병렬 처리",
          serialCount: "직렬 처리",
        }
      : {
          header: "Parallel execution scheduler · scenarios",
          fastLanes: "Fast path (per-object cores)",
          consensus: "Consensus path (serialized on shared)",
          step: "step",
          summary: "Summary",
          fastCount: "Parallel",
          serialCount: "Serialized",
        };

  const fastN = Object.values(sched).filter((s) => s.path === "fast").length;
  const slowN = Object.values(sched).filter((s) => s.path === "consensus").length;

  const COLOR = (i: number) =>
    ["var(--accent)", "var(--warm)", "var(--good)", "var(--purple)", "var(--bad)"][i % 5];

  return (
    <div className="not-prose my-8 rounded-2xl border border-line bg-surface-soft overflow-hidden">
      <div className="px-5 py-3 border-b border-line flex items-center justify-between flex-wrap gap-2">
        <div className="text-xs font-mono uppercase tracking-wider text-muted">
          {L.header}
        </div>
        <div className="flex flex-wrap gap-1">
          {SCENARIOS.map((s) => (
            <button
              key={s.id}
              onClick={() => setScenarioId(s.id)}
              className={cn(
                "text-[11px] font-mono px-2 py-0.5 rounded border",
                scenarioId === s.id
                  ? "border-accent-border-strong text-accent2 bg-accent-bg"
                  : "border-line text-muted hover:text-ink hover:border-accent-border",
              )}
            >
              {s.label[locale]}
            </button>
          ))}
        </div>
      </div>

      {/* Schedule grid */}
      <div className="p-5">
        <div className="grid mb-2" style={{ gridTemplateColumns: `120px repeat(${maxGroup}, minmax(60px, 1fr))` }}>
          <div className="text-[11px] font-mono text-muted">{L.fastLanes}</div>
          {Array.from({ length: maxGroup }).map((_, g) => (
            <div key={g} className="text-[11px] font-mono text-muted text-center">
              {L.step} {g + 1}
            </div>
          ))}
        </div>

        {[0, 1, 2, 3].map((lane) => (
          <div
            key={lane}
            className="grid items-center mb-1"
            style={{ gridTemplateColumns: `120px repeat(${maxGroup}, minmax(60px, 1fr))` }}
          >
            <div className="text-[11px] font-mono text-muted">
              core {lane + 1}
            </div>
            {Array.from({ length: maxGroup }).map((_, g) => {
              const txEntry = Object.entries(sched).find(
                ([, s]) => s.path === "fast" && s.lane === lane && s.group === g,
              );
              if (!txEntry) {
                return (
                  <div
                    key={g}
                    className="h-7 mx-0.5 rounded border border-line"
                    style={{ background: "var(--surface-soft)" }}
                  />
                );
              }
              const [txId] = txEntry;
              const idx = scenario.txs.findIndex((t) => t.id === txId);
              return (
                <motion.div
                  key={g}
                  layout
                  className="h-7 mx-0.5 rounded text-[11px] font-mono text-white flex items-center justify-center"
                  style={{ background: COLOR(idx) }}
                >
                  {txId}
                </motion.div>
              );
            })}
          </div>
        ))}

        <div className="grid mt-3 mb-2" style={{ gridTemplateColumns: `120px repeat(${maxGroup}, minmax(60px, 1fr))` }}>
          <div className="text-[11px] font-mono text-muted">{L.consensus}</div>
          {Array.from({ length: maxGroup }).map((_, g) => (
            <div key={g} />
          ))}
        </div>
        <div
          className="grid items-center"
          style={{ gridTemplateColumns: `120px repeat(${maxGroup}, minmax(60px, 1fr))` }}
        >
          <div className="text-[11px] font-mono text-muted">consensus</div>
          {Array.from({ length: maxGroup }).map((_, g) => {
            const txsAtGroup = Object.entries(sched).filter(
              ([, s]) => s.path === "consensus" && s.group === g,
            );
            if (txsAtGroup.length === 0) {
              return (
                <div
                  key={g}
                  className="h-7 mx-0.5 rounded border border-line"
                  style={{ background: "var(--surface-soft)" }}
                />
              );
            }
            return (
              <div key={g} className="h-7 mx-0.5 rounded flex flex-col gap-0.5 overflow-hidden">
                {txsAtGroup.map(([txId]) => {
                  const idx = scenario.txs.findIndex((t) => t.id === txId);
                  return (
                    <motion.div
                      key={txId}
                      layout
                      className="flex-1 rounded text-[10px] font-mono text-white flex items-center justify-center"
                      style={{ background: COLOR(idx) }}
                    >
                      {txId}
                    </motion.div>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>

      {/* Tx legend + summary */}
      <div className="px-5 pb-5 grid grid-cols-1 md:grid-cols-5 gap-4">
        <div className="md:col-span-3">
          <div className="text-[11px] font-mono uppercase text-muted mb-2">
            inputs
          </div>
          <div className="space-y-1">
            {scenario.txs.map((t, idx) => (
              <div
                key={t.id}
                className="flex items-baseline gap-2 text-[11px] font-mono"
              >
                <span
                  className="h-3 w-3 rounded flex-none"
                  style={{ background: COLOR(idx) }}
                />
                <span className="text-ink">{t.id}</span>
                <span className="text-muted">
                  {t.shared.length === 0
                    ? `owned: ${t.reads.join(", ")}`
                    : `shared: ${t.shared.join(", ")}`}
                </span>
              </div>
            ))}
          </div>
        </div>
        <div className="md:col-span-2 rounded-lg border border-line bg-bg p-4">
          <div className="text-[11px] font-mono uppercase text-muted mb-2">
            {L.summary}
          </div>
          <div className="flex items-baseline justify-between mb-1">
            <span className="text-[12px] text-muted">{L.fastCount}</span>
            <span className="font-mono text-[13px]" style={{ color: "var(--good)" }}>
              {fastN}
            </span>
          </div>
          <div className="flex items-baseline justify-between mb-1">
            <span className="text-[12px] text-muted">{L.serialCount}</span>
            <span className="font-mono text-[13px]" style={{ color: "var(--warm)" }}>
              {slowN}
            </span>
          </div>
          <div className="flex items-baseline justify-between mt-3 pt-3 border-t border-line">
            <span className="text-[12px] text-muted">{L.step}</span>
            <span className="font-mono text-[13px] text-ink">{maxGroup}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
