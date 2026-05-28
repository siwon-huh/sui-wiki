"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { cn } from "@/lib/utils";
import type { Locale } from "@/i18n/locale";

type Step = {
  actor: "wallet" | "fullnode" | "validators" | "consensus" | "executor" | "checkpoint";
  label: { ko: string; en: string };
  detail: { ko: string; en: string };
};

const STEPS: Step[] = [
  {
    actor: "wallet",
    label: { ko: "서명", en: "Sign" },
    detail: {
      en: "The wallet builds a Programmable Transaction Block, sets gas, and signs with Ed25519, Secp256k1, or zkLogin.",
      ko: "지갑이 Programmable Transaction Block을 만들고 가스를 정한 뒤 Ed25519, Secp256k1, 또는 zkLogin으로 서명합니다.",
    },
  },
  {
    actor: "fullnode",
    label: { ko: "제출", en: "Submit" },
    detail: {
      en: "A full node receives the signed transaction and forwards it to every validator in the quorum.",
      ko: "풀노드가 서명된 트랜잭션을 받아 정족수에 해당하는 모든 검증자에게 동시에 전달합니다.",
    },
  },
  {
    actor: "validators",
    label: { ko: "투표", en: "Vote" },
    detail: {
      en: "Each validator runs the same Move runtime, locks input object versions, and signs a vote. 2f+1 weighted votes form a certificate.",
      ko: "검증자들은 똑같은 Move 런타임을 돌리고, 입력 객체의 버전을 잠근 뒤 투표에 서명합니다. 가중치 2f+1이 모이면 인증서가 됩니다.",
    },
  },
  {
    actor: "consensus",
    label: { ko: "Mysticeti DAG", en: "Mysticeti DAG" },
    detail: {
      en: "If any input is a shared object, the certificate goes through Mysticeti consensus to fix the execution order.",
      ko: "공유 객체가 하나라도 들어 있으면 인증서는 실행 순서를 정하기 위해 Mysticeti 합의를 거칩니다.",
    },
  },
  {
    actor: "executor",
    label: { ko: "실행", en: "Execute" },
    detail: {
      en: "Validators run the certificate against the locked input objects. Effects are produced deterministically and signed.",
      ko: "검증자들이 잠궈둔 입력 객체에 대고 인증서를 실행합니다. 효과(effects)는 결정론적으로 만들어지고 서명됩니다.",
    },
  },
  {
    actor: "checkpoint",
    label: { ko: "체크포인트", en: "Checkpoint" },
    detail: {
      en: "The effects are bundled into a checkpoint. The transaction is final and visible to indexers within roughly 390 ms median on mainnet.",
      ko: "효과들이 체크포인트에 묶이면 트랜잭션은 완결됩니다. 메인넷 기준 중앙값 약 390 ms 안에 인덱서까지 도달합니다.",
    },
  },
];

const COLORS: Record<Step["actor"], string> = {
  wallet: "#1e8af0",
  fullnode: "#0066c0",
  validators: "#8250df",
  consensus: "#bf5915",
  executor: "#1a7f37",
  checkpoint: "#9a6700",
};

export function TransactionFlow({ locale = "ko" }: { locale?: Locale }) {
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    if (!playing) return;
    const t = setTimeout(() => {
      setStep((s) => {
        if (s + 1 >= STEPS.length) {
          setPlaying(false);
          return STEPS.length - 1;
        }
        return s + 1;
      });
    }, 1500);
    return () => clearTimeout(t);
  }, [playing, step]);

  const headerLabel =
    locale === "ko" ? "트랜잭션 한살이, 인터랙티브" : "Transaction lifecycle, interactive";

  return (
    <div className="not-prose my-8 rounded-2xl border border-line bg-surface-soft overflow-hidden">
      <div className="px-5 py-3 border-b border-line flex items-center justify-between">
        <div className="text-xs font-mono uppercase tracking-wider text-muted">
          {headerLabel}
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              setStep(0);
              setPlaying(true);
            }}
            className="px-3 py-1 text-xs rounded-md border border-accent-border bg-accent-bg text-accent2 hover:bg-accent-bg-strong"
          >
            {playing
              ? locale === "ko"
                ? "재생 중…"
                : "Playing…"
              : locale === "ko"
                ? "▶ 재생"
                : "▶ Play"}
          </button>
          <button
            onClick={() => {
              setStep(0);
              setPlaying(false);
            }}
            className="px-3 py-1 text-xs rounded-md border border-line text-muted hover:text-ink"
          >
            {locale === "ko" ? "초기화" : "Reset"}
          </button>
        </div>
      </div>

      <div className="px-2 sm:px-5 pt-8 pb-4">
        <svg viewBox="0 0 780 200" className="w-full h-auto">
          {STEPS.map((s, i) => {
            const x = 60 + i * 130;
            const active = i <= step;
            return (
              <g key={s.actor}>
                {i < STEPS.length - 1 && (
                  <line
                    x1={x + 26}
                    x2={x + 130 - 26}
                    y1={80}
                    y2={80}
                    stroke={i < step ? COLORS[s.actor] : "var(--line)"}
                    strokeWidth={2}
                    strokeDasharray={i < step ? "0" : "4 4"}
                  />
                )}
                <motion.circle
                  cx={x}
                  cy={80}
                  r={22}
                  fill={active ? COLORS[s.actor] : "var(--surface)"}
                  stroke={active ? COLORS[s.actor] : "var(--line)"}
                  strokeWidth={2}
                  initial={false}
                  animate={{
                    scale: i === step ? [1, 1.18, 1] : 1,
                    opacity: active ? 1 : 0.7,
                  }}
                  transition={{ duration: 0.6 }}
                  onClick={() => setStep(i)}
                  style={{ cursor: "pointer" }}
                />
                <text
                  x={x}
                  y={84}
                  textAnchor="middle"
                  fontSize={11}
                  fontWeight={600}
                  fill={active ? "#ffffff" : "var(--muted)"}
                  pointerEvents="none"
                >
                  {i + 1}
                </text>
                <text
                  x={x}
                  y={130}
                  textAnchor="middle"
                  fontSize={12}
                  fill={active ? "var(--ink)" : "var(--muted)"}
                  fontWeight={i === step ? 600 : 400}
                  pointerEvents="none"
                >
                  {s.label[locale]}
                </text>
                <text
                  x={x}
                  y={148}
                  textAnchor="middle"
                  fontSize={9}
                  fill="var(--muted)"
                  fontFamily="JetBrains Mono"
                  pointerEvents="none"
                >
                  {s.actor}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      <div className="px-5 pb-5">
        <AnimatePresence mode="wait">
          <motion.div
            key={step}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
            className="rounded-lg border border-line bg-bg-glass p-4"
          >
            <div
              className="text-xs font-mono uppercase tracking-wider mb-1"
              style={{ color: COLORS[STEPS[step].actor] }}
            >
              {locale === "ko" ? `단계 ${step + 1}` : `Step ${step + 1}`} / {STEPS[step].actor}
            </div>
            <div className="text-ink font-medium mb-1">{STEPS[step].label[locale]}</div>
            <div className="text-sm text-muted leading-relaxed">{STEPS[step].detail[locale]}</div>
          </motion.div>
        </AnimatePresence>

        <div className="mt-3 flex gap-1.5">
          {STEPS.map((_, i) => (
            <button
              key={i}
              className={cn(
                "h-1.5 flex-1 rounded-full transition-colors",
                i <= step ? "bg-accent" : "bg-line",
              )}
              onClick={() => setStep(i)}
              aria-label={`Go to step ${i + 1}`}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
