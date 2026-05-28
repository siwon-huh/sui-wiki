"use client";

import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import type { Locale } from "@/i18n/locale";

const TOTAL = 100;

export function WalrusEncoding({ locale = "ko" }: { locale?: Locale }) {
  const [primary, setPrimary] = useState(33);
  const [secondary, setSecondary] = useState(67);
  const [failed, setFailed] = useState(20);

  const stake = TOTAL;
  const f = Math.floor((stake - 1) / 3);

  const status = useMemo(() => {
    const aliveSecondary = secondary - Math.min(failed, secondary);
    const reqSecondary = 2 * f + 1;
    const ok = aliveSecondary >= reqSecondary;
    return { ok, aliveSecondary, reqSecondary };
  }, [secondary, failed, f]);

  const L = locale === "ko"
    ? {
        header: "Walrus Red Stuff, 슬라이버 가용성 시뮬레이터",
        labels: { primary: "1차 슬라이버", secondary: "2차 슬라이버", failed: "장애 노드" },
        recoverable: "복원 가능한가요?",
        yes: "✓ 가능",
        no: "✗ 불가",
        need: (a: number, b: number) => `생존 2차 = ${a} / 필요 ${b} (2f+1)`,
      }
    : {
        header: "Walrus Red Stuff, sliver availability simulator",
        labels: { primary: "Primary slivers", secondary: "Secondary slivers", failed: "Failed nodes" },
        recoverable: "Recoverable?",
        yes: "✓ Yes",
        no: "✗ No",
        need: (a: number, b: number) => `alive sec = ${a} / need ${b} (2f+1)`,
      };

  return (
    <div className="not-prose my-8 rounded-2xl border border-line bg-surface-soft overflow-hidden">
      <div className="px-5 py-3 border-b border-line">
        <div className="text-xs font-mono uppercase tracking-wider text-muted">{L.header}</div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-5">
        <div className="md:col-span-3 p-6 border-b md:border-b-0 md:border-r border-line">
          <svg viewBox="0 0 420 220" className="w-full h-auto">
            <rect x={20} y={88} width={70} height={44} rx={6} fill="var(--surface)" stroke="var(--accent)" strokeWidth={1.5} />
            <text x={55} y={110} textAnchor="middle" fontSize={11} fill="var(--ink)" fontWeight={600}>blob</text>
            <text x={55} y={124} textAnchor="middle" fontSize={9} fill="var(--muted)" fontFamily="JetBrains Mono">12 MB</text>

            <line x1={90} y1={110} x2={140} y2={110} stroke="var(--line)" strokeWidth={1.5} />
            <text x={115} y={104} textAnchor="middle" fontSize={9} fill="var(--muted)" fontFamily="JetBrains Mono">RS</text>

            {Array.from({ length: 30 }).map((_, i) => {
              const col = i % 6;
              const row = Math.floor(i / 6);
              const x = 150 + col * 38;
              const y = 30 + row * 36;
              const isPrimary = i < (primary / 100) * 30;
              const isFailed = i % Math.max(1, Math.round(30 / Math.max(1, failed * 0.3))) === 0 && i < failed * 0.3;
              return (
                <motion.g key={i} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.02 }}>
                  <rect
                    x={x}
                    y={y}
                    width={28}
                    height={20}
                    rx={3}
                    fill={isFailed ? "var(--bad-bg)" : isPrimary ? "#1e8af0" : "#8250df"}
                    opacity={isFailed ? 0.45 : 0.85}
                    stroke={isFailed ? "#d1242f" : "transparent"}
                    strokeDasharray={isFailed ? "2 2" : "0"}
                  />
                </motion.g>
              );
            })}

            <text x={150} y={210} fontSize={9} fill="var(--muted)" fontFamily="JetBrains Mono">
              <tspan fill="#1e8af0">▮</tspan> primary
              <tspan dx={10} fill="#8250df">▮</tspan> secondary
              <tspan dx={10} fill="#d1242f">▮</tspan> failed
            </text>
          </svg>
        </div>

        <div className="md:col-span-2 p-6 bg-bg-glass space-y-5">
          <Slider label={L.labels.primary}    sub={primary + "%"}   value={primary}    onChange={setPrimary}   max={50} />
          <Slider label={L.labels.secondary}  sub={secondary + "%"} value={secondary}  onChange={setSecondary} max={100} />
          <Slider label={L.labels.failed}     sub={failed + "%"}    value={failed}     onChange={setFailed}    max={67} />

          <div className="pt-4 border-t border-line">
            <div className="text-[11px] font-mono uppercase text-muted mb-1">{L.recoverable}</div>
            <motion.div
              key={status.ok ? "y" : "n"}
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className={"text-2xl font-display font-semibold " + (status.ok ? "text-good" : "text-bad")}
            >
              {status.ok ? L.yes : L.no}
            </motion.div>
            <div className="text-[11px] text-muted mt-1 font-mono">
              {L.need(status.aliveSecondary, status.reqSecondary)}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function Slider({
  label, sub, value, onChange, max,
}: { label: string; sub: string; value: number; onChange: (v: number) => void; max: number }) {
  return (
    <div>
      <div className="flex items-baseline justify-between mb-1">
        <label className="text-sm text-ink">{label}</label>
        <span className="text-[11px] font-mono text-muted">{sub}</span>
      </div>
      <input
        type="range"
        min={0}
        max={max}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-accent"
      />
    </div>
  );
}
