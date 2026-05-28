"use client";

import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import type { Locale } from "@/i18n/locale";

/* Simplified Sui staking yield calculator.
   Numbers are illustrative; the structure mirrors the actual protocol. */

const TOTAL_SUPPLY = 10_000_000_000; // SUI, post-genesis target

type Inputs = {
  stake: number;                 // SUI staked by user
  validatorCommissionBps: number; // 0-2000 (0-20%)
  networkTotalStake: number;     // total network stake (SUI)
  storageFundSize: number;       // SUI in storage fund
  txsPerSecond: number;          // average network TPS
};

function compute(i: Inputs) {
  // 1. Subsidy budget per epoch (24h). Tapering schedule, illustrative.
  //    Genesis 2023 ~ ~1% annual subsidy, tapering to near-zero by 2030.
  const annualSubsidyPct = 0.0042; // mainnet 2026 figure, ~0.42% annual
  const annualSubsidy = TOTAL_SUPPLY * annualSubsidyPct;
  const epochSubsidy = annualSubsidy / 365;

  // 2. Gas revenue per epoch (computation + storage).
  //    Average tx burns ~0.0007 SUI net; some refunded.
  const txsPerEpoch = i.txsPerSecond * 86_400;
  const grossGasSui = txsPerEpoch * 0.0007;
  // computation portion goes to validators; storage portion enters the fund.
  const computationToValidators = grossGasSui * 0.7;
  const storageToFund = grossGasSui * 0.3;

  // 3. Storage fund yield. The fund participates in staking; its yield is
  //    distributed to validators as compensation for serving historical state.
  const fundYieldRatePerEpoch =
    (epochSubsidy / Math.max(i.networkTotalStake, 1)) * 0.9;
  const fundYieldPerEpoch = i.storageFundSize * fundYieldRatePerEpoch;

  // 4. Total validator pool per epoch.
  const validatorPool =
    epochSubsidy + computationToValidators + fundYieldPerEpoch;

  // 5. Staker share before commission.
  const userShareFraction = i.stake / Math.max(i.networkTotalStake, 1);
  const userGrossPerEpoch = validatorPool * userShareFraction;

  // 6. Commission deducted.
  const commission = userGrossPerEpoch * (i.validatorCommissionBps / 10_000);
  const userNetPerEpoch = userGrossPerEpoch - commission;

  // 7. Annualized.
  const userNetPerYear = userNetPerEpoch * 365;
  const apy = (userNetPerYear / Math.max(i.stake, 1)) * 100;

  return {
    annualSubsidy,
    epochSubsidy,
    txsPerEpoch,
    grossGasSui,
    computationToValidators,
    storageToFund,
    fundYieldPerEpoch,
    validatorPool,
    userShareFraction,
    userGrossPerEpoch,
    commission,
    userNetPerEpoch,
    userNetPerYear,
    apy,
  };
}

const DEFAULTS: Inputs = {
  stake: 10_000,
  validatorCommissionBps: 500, // 5%
  networkTotalStake: 7_500_000_000, // ~75% of supply staked
  storageFundSize: 1_200_000_000,
  txsPerSecond: 300,
};

export function SuiYield({ locale = "ko" }: { locale?: Locale }) {
  const [i, setI] = useState<Inputs>(DEFAULTS);
  const r = useMemo(() => compute(i), [i]);

  const L =
    locale === "ko"
      ? {
          header: "스테이킹 수익률 계산기",
          inputs: "입력",
          stake: "내 스테이크 (SUI)",
          commission: "검증자 수수료",
          total: "네트워크 총 스테이크 (SUI)",
          fund: "스토리지 펀드 (SUI)",
          tps: "평균 TPS",
          reset: "기본값으로",
          breakdown: "수익 분해 (한 에폭 = 24h)",
          subsidy: "프로토콜 보조금",
          fees: "사용자 가스",
          fundYield: "펀드 수익",
          pool: "검증자 풀",
          userGross: "내 몫 (수수료 전)",
          userNet: "내 몫 (수수료 후)",
          annual: "연환산",
          apyLabel: "APY",
        }
      : {
          header: "Staking yield calculator",
          inputs: "Inputs",
          stake: "Your stake (SUI)",
          commission: "Validator commission",
          total: "Network total stake (SUI)",
          fund: "Storage fund (SUI)",
          tps: "Average TPS",
          reset: "Defaults",
          breakdown: "Reward breakdown (per 24h epoch)",
          subsidy: "Protocol subsidy",
          fees: "User gas",
          fundYield: "Fund yield",
          pool: "Validator pool",
          userGross: "Your gross",
          userNet: "Your net (after commission)",
          annual: "Annualized",
          apyLabel: "APY",
        };

  return (
    <div className="not-prose my-8 rounded-2xl border border-line bg-surface-soft overflow-hidden">
      <div className="px-5 py-3 border-b border-line flex items-center justify-between">
        <div className="text-xs font-mono uppercase tracking-wider text-muted">
          {L.header}
        </div>
        <button
          onClick={() => setI(DEFAULTS)}
          className="text-[11px] font-mono px-2 py-0.5 rounded border border-line text-muted hover:text-ink"
        >
          {L.reset}
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-5">
        <div className="md:col-span-2 p-5 border-b md:border-b-0 md:border-r border-line space-y-4">
          <div className="text-[11px] font-mono uppercase text-muted">
            {L.inputs}
          </div>
          <NumInput
            label={L.stake}
            value={i.stake}
            min={1}
            max={1_000_000}
            step={100}
            onChange={(v) => setI({ ...i, stake: v })}
          />
          <NumInput
            label={L.commission}
            value={i.validatorCommissionBps / 100}
            min={0}
            max={20}
            step={0.25}
            suffix="%"
            onChange={(v) =>
              setI({ ...i, validatorCommissionBps: Math.round(v * 100) })
            }
          />
          <NumInput
            label={L.total}
            value={i.networkTotalStake / 1_000_000}
            min={100}
            max={10_000}
            step={50}
            suffix="M"
            onChange={(v) => setI({ ...i, networkTotalStake: v * 1_000_000 })}
          />
          <NumInput
            label={L.fund}
            value={i.storageFundSize / 1_000_000}
            min={0}
            max={5_000}
            step={50}
            suffix="M"
            onChange={(v) => setI({ ...i, storageFundSize: v * 1_000_000 })}
          />
          <NumInput
            label={L.tps}
            value={i.txsPerSecond}
            min={10}
            max={50_000}
            step={10}
            onChange={(v) => setI({ ...i, txsPerSecond: v })}
          />
        </div>

        <div className="md:col-span-3 p-5 bg-bg space-y-3">
          <div className="text-[11px] font-mono uppercase text-muted">
            {L.breakdown}
          </div>

          <Bar label={L.subsidy}    tone="var(--accent)" value={r.epochSubsidy}            total={r.validatorPool} />
          <Bar label={L.fees}       tone="var(--warm)"   value={r.computationToValidators} total={r.validatorPool} />
          <Bar label={L.fundYield}  tone="var(--good)"   value={r.fundYieldPerEpoch}       total={r.validatorPool} />

          <div className="pt-2 mt-2 border-t border-line">
            <Row label={L.pool}      value={fmt(r.validatorPool) + " SUI"} />
            <Row label={L.userGross} value={fmt(r.userGrossPerEpoch) + " SUI"} />
            <Row label={L.userNet}   value={fmt(r.userNetPerEpoch) + " SUI"} accent />
            <Row label={L.annual}    value={fmt(r.userNetPerYear) + " SUI"} />
          </div>

          <div className="pt-3 mt-2 border-t border-line">
            <div className="text-[11px] font-mono uppercase text-muted mb-1">
              {L.apyLabel}
            </div>
            <motion.div
              key={r.apy.toFixed(3)}
              initial={{ opacity: 0, y: 2 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-2xl font-display font-semibold tabular-nums"
              style={{ color: "var(--accent)" }}
            >
              {r.apy.toFixed(2)} %
            </motion.div>
          </div>
        </div>
      </div>
    </div>
  );
}

function NumInput({
  label,
  value,
  onChange,
  min,
  max,
  step,
  suffix,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  min: number;
  max: number;
  step: number;
  suffix?: string;
}) {
  return (
    <div>
      <div className="flex items-baseline justify-between mb-1">
        <label className="text-[12px] text-inkSoft">{label}</label>
        <span className="text-[11px] font-mono text-muted tabular-nums">
          {fmt(value)} {suffix ?? ""}
        </span>
      </div>
      <input
        type="range"
        value={value}
        min={min}
        max={max}
        step={step}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-current"
        style={{ color: "var(--accent)" }}
      />
    </div>
  );
}

function Bar({
  label,
  tone,
  value,
  total,
}: {
  label: string;
  tone: string;
  value: number;
  total: number;
}) {
  const pct = total > 0 ? (value / total) * 100 : 0;
  return (
    <div>
      <div className="flex items-baseline justify-between mb-1">
        <span className="text-[11px] font-mono text-muted">{label}</span>
        <span className="text-[11px] font-mono text-ink tabular-nums">
          {fmt(value)} SUI · {pct.toFixed(1)}%
        </span>
      </div>
      <div className="h-1.5 rounded-full bg-line overflow-hidden">
        <motion.div
          animate={{ width: `${pct}%` }}
          className="h-full"
          style={{ background: tone }}
        />
      </div>
    </div>
  );
}

function Row({
  label,
  value,
  accent,
}: {
  label: string;
  value: string;
  accent?: boolean;
}) {
  return (
    <div className="flex items-baseline justify-between py-0.5">
      <span className="text-[11px] font-mono text-muted">{label}</span>
      <span
        className="font-mono text-[12px] tabular-nums"
        style={{ color: accent ? "var(--accent)" : "var(--ink)" }}
      >
        {value}
      </span>
    </div>
  );
}

function fmt(n: number): string {
  if (Math.abs(n) >= 1_000_000)
    return (n / 1_000_000).toFixed(2) + "M";
  if (Math.abs(n) >= 1_000) return (n / 1_000).toFixed(2) + "k";
  if (Math.abs(n) >= 1) return n.toFixed(2);
  if (Math.abs(n) > 0) return n.toFixed(5);
  return "0";
}
