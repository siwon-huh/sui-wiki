"use client";

import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import type { Locale } from "@/i18n/locale";

/* Simulate Mysticeti's safety/liveness against validator failures.
   - 10 validators, each with stake + state (honest|crashed|byzantine)
   - Compute total stake, byzantine stake, alive stake
   - Show 2f+1 thresholds and which conditions break */

type State = "honest" | "crashed" | "byzantine";

type Validator = {
  id: string;
  stake: number;
  state: State;
};

const INITIAL: Validator[] = [
  { id: "v1",  stake: 12, state: "honest" },
  { id: "v2",  stake: 11, state: "honest" },
  { id: "v3",  stake: 10, state: "honest" },
  { id: "v4",  stake: 10, state: "honest" },
  { id: "v5",  stake:  9, state: "honest" },
  { id: "v6",  stake:  9, state: "honest" },
  { id: "v7",  stake:  9, state: "honest" },
  { id: "v8",  stake:  8, state: "honest" },
  { id: "v9",  stake:  8, state: "honest" },
  { id: "v10", stake:  6, state: "honest" }, // sums to 92
];
// Total stake adjusted to 100
const NORMALIZED: Validator[] = (() => {
  const total = INITIAL.reduce((s, v) => s + v.stake, 0);
  return INITIAL.map((v) => ({
    ...v,
    stake: Math.round((v.stake / total) * 100),
  }));
})();

function analyze(vs: Validator[]) {
  const total = vs.reduce((s, v) => s + v.stake, 0);
  const byzStake = vs.filter((v) => v.state === "byzantine").reduce((s, v) => s + v.stake, 0);
  const crashedStake = vs.filter((v) => v.state === "crashed").reduce((s, v) => s + v.stake, 0);
  const honestAliveStake = vs.filter((v) => v.state === "honest").reduce((s, v) => s + v.stake, 0);
  // BFT model: total = 3f+1 → f = (total-1)/3
  const f = (total - 1) / 3;
  const twofPlus1 = Math.floor(2 * f) + 1;
  // Safety: byzantine ≤ f
  const safetyHolds = byzStake <= f;
  // Liveness: honest alive ≥ 2f+1
  const livenessHolds = honestAliveStake >= twofPlus1;
  return {
    total,
    f,
    twofPlus1,
    byzStake,
    crashedStake,
    honestAliveStake,
    safetyHolds,
    livenessHolds,
  };
}

const STATE_COLOR: Record<State, string> = {
  honest: "var(--good)",
  crashed: "var(--muted)",
  byzantine: "var(--bad)",
};

const STATE_NEXT: Record<State, State> = {
  honest: "crashed",
  crashed: "byzantine",
  byzantine: "honest",
};

export function BftFailureSim({ locale = "ko" }: { locale?: Locale }) {
  const [vs, setVs] = useState<Validator[]>(NORMALIZED);
  const r = useMemo(() => analyze(vs), [vs]);

  function cycle(id: string) {
    setVs((cur) => cur.map((v) => (v.id !== id ? v : { ...v, state: STATE_NEXT[v.state] })));
  }

  function reset() {
    setVs(NORMALIZED);
  }

  function applyPreset(states: State[]) {
    setVs((cur) => cur.map((v, i) => ({ ...v, state: states[i] ?? "honest" })));
  }

  const L =
    locale === "ko"
      ? {
          header: "BFT 장애 시뮬레이터 · 클릭으로 상태 전환",
          tip: "honest → crashed → byzantine → honest",
          presetsHeader: "프리셋",
          presets: [
            { name: "모두 정직", states: Array(10).fill("honest") as State[] },
            { name: "f 직전 (29% 비잔틴)", states: ["byzantine","byzantine","byzantine"].concat(Array(7).fill("honest")) as State[] },
            { name: "f 초과 (40% 비잔틴)", states: ["byzantine","byzantine","byzantine","byzantine"].concat(Array(6).fill("honest")) as State[] },
            { name: "활성 한계 (장애 35%)", states: ["crashed","crashed","crashed","crashed"].concat(Array(6).fill("honest")) as State[] },
          ],
          total: "총 스테이크",
          fLabel: "f",
          twoFP1: "2f+1",
          byz: "비잔틴",
          crashed: "장애",
          honest: "정직(활성)",
          safetyTitle: "안전성 (byz ≤ f)",
          livenessTitle: "활성 (활성 ≥ 2f+1)",
          ok: "유지",
          broken: "깨짐",
        }
      : {
          header: "BFT failure simulator, click to cycle state",
          tip: "honest → crashed → byzantine → honest",
          presetsHeader: "Presets",
          presets: [
            { name: "All honest", states: Array(10).fill("honest") as State[] },
            { name: "Near f (29% byz)", states: ["byzantine","byzantine","byzantine"].concat(Array(7).fill("honest")) as State[] },
            { name: "Past f (40% byz)", states: ["byzantine","byzantine","byzantine","byzantine"].concat(Array(6).fill("honest")) as State[] },
            { name: "Liveness edge (35% down)", states: ["crashed","crashed","crashed","crashed"].concat(Array(6).fill("honest")) as State[] },
          ],
          total: "Total stake",
          fLabel: "f",
          twoFP1: "2f+1",
          byz: "Byzantine",
          crashed: "Crashed",
          honest: "Honest alive",
          safetyTitle: "Safety (byz ≤ f)",
          livenessTitle: "Liveness (alive ≥ 2f+1)",
          ok: "Holds",
          broken: "Broken",
        };

  const maxStake = Math.max(...vs.map((v) => v.stake));

  return (
    <div className="not-prose my-8 rounded-2xl border border-line bg-surface-soft overflow-hidden">
      <div className="px-5 py-3 border-b border-line flex items-center justify-between flex-wrap gap-2">
        <div className="text-xs font-mono uppercase tracking-wider text-muted">
          {L.header}
        </div>
        <div className="text-[11px] font-mono text-muted">{L.tip}</div>
      </div>

      {/* Validators row */}
      <div className="px-5 py-5 grid grid-cols-5 sm:grid-cols-10 gap-1.5">
        {vs.map((v) => {
          const h = 30 + (v.stake / maxStake) * 50;
          return (
            <button
              key={v.id}
              onClick={() => cycle(v.id)}
              className="group flex flex-col items-center"
              title={`${v.id} · ${v.stake}% stake · ${v.state}`}
            >
              <div className="text-[10px] font-mono text-muted mb-0.5">
                {v.stake}
              </div>
              <motion.div
                layout
                animate={{ height: h }}
                className="w-full rounded-t-sm transition-colors"
                style={{
                  background: STATE_COLOR[v.state],
                  opacity: v.state === "crashed" ? 0.45 : 1,
                }}
              />
              <div className="text-[10px] font-mono text-muted mt-1">
                {v.id}
              </div>
            </button>
          );
        })}
      </div>

      {/* Presets */}
      <div className="px-5 pb-2 flex items-center gap-1.5 flex-wrap">
        <span className="text-[11px] font-mono uppercase text-muted mr-1">
          {L.presetsHeader}:
        </span>
        {L.presets.map((p) => (
          <button
            key={p.name}
            onClick={() => applyPreset(p.states)}
            className="text-[11px] font-mono px-2 py-0.5 rounded border border-line text-muted hover:text-ink hover:border-accent-border"
          >
            {p.name}
          </button>
        ))}
        <button
          onClick={reset}
          className="ml-auto text-[11px] font-mono text-muted hover:text-ink"
        >
          reset
        </button>
      </div>

      {/* Aggregate bars */}
      <div className="px-5 py-3">
        <StakeBar
          label={L.byz}
          value={r.byzStake}
          total={r.total}
          tone="var(--bad)"
          threshold={r.f}
          thresholdLabel={`f = ${r.f.toFixed(1)}`}
        />
        <StakeBar
          label={L.crashed}
          value={r.crashedStake}
          total={r.total}
          tone="var(--muted)"
        />
        <StakeBar
          label={L.honest}
          value={r.honestAliveStake}
          total={r.total}
          tone="var(--good)"
          threshold={r.twofPlus1}
          thresholdLabel={`2f+1 = ${r.twofPlus1}`}
        />
      </div>

      {/* Verdicts */}
      <div className="border-t border-line grid grid-cols-1 sm:grid-cols-2">
        <Verdict label={L.safetyTitle} ok={r.safetyHolds} okLabel={L.ok} badLabel={L.broken} />
        <Verdict label={L.livenessTitle} ok={r.livenessHolds} okLabel={L.ok} badLabel={L.broken} />
      </div>
    </div>
  );
}

function StakeBar({
  label,
  value,
  total,
  tone,
  threshold,
  thresholdLabel,
}: {
  label: string;
  value: number;
  total: number;
  tone: string;
  threshold?: number;
  thresholdLabel?: string;
}) {
  const pct = total > 0 ? (value / total) * 100 : 0;
  const thresholdPct = threshold != null && total > 0 ? (threshold / total) * 100 : 0;
  return (
    <div className="mb-2">
      <div className="flex items-baseline justify-between mb-1 text-[11px] font-mono">
        <span className="text-muted">{label}</span>
        <span style={{ color: tone }}>
          {value}/{total}
        </span>
      </div>
      <div className="relative h-2.5 rounded-full bg-line overflow-visible">
        <motion.div
          animate={{ width: `${pct}%` }}
          className="absolute left-0 top-0 bottom-0 rounded-full"
          style={{ background: tone }}
        />
        {threshold != null && (
          <div
            className="absolute top-[-3px] bottom-[-3px] w-px"
            style={{
              left: `${thresholdPct}%`,
              background: "var(--ink)",
            }}
          >
            <div
              className="absolute -top-4 -translate-x-1/2 text-[10px] font-mono"
              style={{ color: "var(--ink)" }}
            >
              {thresholdLabel}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function Verdict({
  label,
  ok,
  okLabel,
  badLabel,
}: {
  label: string;
  ok: boolean;
  okLabel: string;
  badLabel: string;
}) {
  return (
    <div
      className="p-4 border-r last:border-r-0 border-line"
      style={{
        background: ok ? "var(--good-bg)" : "var(--bad-bg)",
      }}
    >
      <div
        className="text-[11px] font-mono uppercase tracking-wider mb-1"
        style={{ color: ok ? "var(--good)" : "var(--bad)" }}
      >
        {label}
      </div>
      <motion.div
        key={ok ? "ok" : "no"}
        initial={{ scale: 0.95 }}
        animate={{ scale: 1 }}
        className="text-lg font-display font-semibold"
        style={{ color: ok ? "var(--good)" : "var(--bad)" }}
      >
        {ok ? "✓ " + okLabel : "✗ " + badLabel}
      </motion.div>
    </div>
  );
}
