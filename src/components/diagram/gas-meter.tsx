"use client";

import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import type { Locale } from "@/i18n/locale";

const RGP = 750;
const STORAGE_PER_BYTE = 76;
const STORAGE_REBATE = 0.99;
const PER_OBJECT_OVERHEAD = 1000;
const COMP_BUCKETS = [
  { max: 1_000, name: "tiny" },
  { max: 5_000, name: "small" },
  { max: 10_000, name: "modest" },
  { max: 20_000, name: "medium" },
  { max: 50_000, name: "large" },
  { max: 100_000, name: "huge" },
];

function bucket(units: number) {
  for (const b of COMP_BUCKETS) if (units <= b.max) return b;
  return COMP_BUCKETS[COMP_BUCKETS.length - 1];
}

const fmt = (mist: number) => {
  const sui = mist / 1_000_000_000;
  if (Math.abs(sui) >= 0.001) return sui.toFixed(6) + " SUI";
  return mist.toLocaleString() + " MIST";
};

export function GasMeter({ locale = "ko" }: { locale?: Locale }) {
  const [compUnits, setCompUnits] = useState(8000);
  const [bytesAdded, setBytesAdded] = useState(200);
  const [bytesRemoved, setBytesRemoved] = useState(0);

  const calc = useMemo(() => {
    const b = bucket(compUnits);
    const computationCost = b.max * RGP;
    const storageCost = bytesAdded * STORAGE_PER_BYTE + PER_OBJECT_OVERHEAD;
    const rebate = Math.floor(bytesRemoved * STORAGE_PER_BYTE * STORAGE_REBATE);
    const netCost = computationCost + storageCost - rebate;
    return { b, computationCost, storageCost, rebate, netCost };
  }, [compUnits, bytesAdded, bytesRemoved]);

  const L = locale === "ko"
    ? {
        header: "가스 계산기, 인터랙티브",
        comp: "연산 단위",
        bucketed: (n: string, max: number) => `버킷 → ${n} (${max.toLocaleString()} u)`,
        added: "추가된 바이트 (생성된 스토리지)",
        removed: "삭제된 바이트 (해제된 스토리지)",
        unit: "B",
        rebateNote: "(99% 환급)",
        consts: "상수값 (메인넷 약 v86)",
        ks: ["기준 가스 가격", "바이트당 스토리지", "스토리지 환급", "객체당 오버헤드"],
        total: "총 가스",
        rowComp: "연산",
        rowStorage: "스토리지 (신규)",
        rowRebate: "스토리지 환급",
        net: "순비용",
        netNeg: "순부(-): 이 트랜잭션은 오히려 돈을 돌려받습니다.",
        netPos: "가스 코인에서 차감되고, 남은 예산은 다시 코인으로 돌아갑니다.",
      }
    : {
        header: "Gas estimator, interactive",
        comp: "Computation units",
        bucketed: (n: string, max: number) => `bucketed → ${n} (${max.toLocaleString()} u)`,
        added: "Bytes added (storage created)",
        removed: "Bytes removed (storage freed)",
        unit: "B",
        rebateNote: "(refunded at 99%)",
        consts: "Constants (mainnet ~v86)",
        ks: ["reference_gas_price", "storage / byte", "storage rebate", "per-object overhead"],
        total: "Total gas",
        rowComp: "Computation",
        rowStorage: "Storage (new)",
        rowRebate: "Storage rebate",
        net: "Net cost",
        netNeg: "Net negative: this transaction pays you back.",
        netPos: "Charged from the gas coin; any unused budget returns.",
      };

  return (
    <div className="not-prose my-8 rounded-2xl border border-line bg-surface-soft overflow-hidden">
      <div className="px-5 py-3 border-b border-line">
        <div className="text-xs font-mono uppercase tracking-wider text-muted">
          {L.header}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-5">
        <div className="md:col-span-3 p-6 border-b md:border-b-0 md:border-r border-line space-y-5">
          <Slider
            label={L.comp}
            sub={L.bucketed(calc.b.name, calc.b.max)}
            value={compUnits}
            min={50}
            max={100_000}
            step={50}
            onChange={setCompUnits}
            color="#1e8af0"
          />
          <Slider
            label={L.added}
            sub={`${bytesAdded.toLocaleString()} ${L.unit}`}
            value={bytesAdded}
            min={0}
            max={5_000}
            step={10}
            onChange={setBytesAdded}
            color="#bf5915"
          />
          <Slider
            label={L.removed}
            sub={`${bytesRemoved.toLocaleString()} ${L.unit} ${L.rebateNote}`}
            value={bytesRemoved}
            min={0}
            max={5_000}
            step={10}
            onChange={setBytesRemoved}
            color="#1a7f37"
          />

          <div className="rounded-lg border border-line bg-bg-glass p-4">
            <div className="text-[11px] font-mono uppercase text-muted mb-2">{L.consts}</div>
            <div className="grid grid-cols-2 gap-2 text-[11px] font-mono text-muted">
              <span>{L.ks[0]}</span><span className="text-accent2">{RGP} MIST/u</span>
              <span>{L.ks[1]}</span><span className="text-accent2">{STORAGE_PER_BYTE} MIST</span>
              <span>{L.ks[2]}</span><span className="text-accent2">{(STORAGE_REBATE * 100).toFixed(0)} %</span>
              <span>{L.ks[3]}</span><span className="text-accent2">{PER_OBJECT_OVERHEAD} MIST</span>
            </div>
          </div>
        </div>

        <div className="md:col-span-2 p-6 bg-bg-glass">
          <div className="text-xs font-mono uppercase tracking-wider text-muted mb-4">{L.total}</div>

          <Row label={L.rowComp}    tone="#1e8af0" value={fmt(calc.computationCost)} />
          <Row label={L.rowStorage} tone="#bf5915" value={fmt(calc.storageCost)} />
          <Row label={L.rowRebate}  tone="#1a7f37" value={"−" + fmt(calc.rebate)} />

          <div className="mt-4 pt-4 border-t border-line">
            <div className="text-[11px] font-mono uppercase text-muted mb-1">{L.net}</div>
            <motion.div
              key={calc.netCost}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-2xl font-display font-semibold text-ink tabular-nums"
            >
              {fmt(calc.netCost)}
            </motion.div>
            <div className="text-xs text-muted mt-1">
              {calc.netCost < 0 ? L.netNeg : L.netPos}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function Slider({
  label, sub, value, min, max, step, onChange, color,
}: {
  label: string; sub: string; value: number;
  min: number; max: number; step: number;
  onChange: (v: number) => void; color: string;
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

function Row({ label, value, tone }: { label: string; value: string; tone: string }) {
  return (
    <div className="flex items-baseline justify-between py-1.5 border-b border-line-soft last:border-0">
      <div className="flex items-center gap-2">
        <span className="h-2 w-2 rounded-full" style={{ background: tone }} />
        <span className="text-sm text-muted">{label}</span>
      </div>
      <span className="font-mono text-sm text-ink tabular-nums">{value}</span>
    </div>
  );
}
