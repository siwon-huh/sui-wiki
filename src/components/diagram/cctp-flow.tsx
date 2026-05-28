"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { Locale } from "@/i18n/locale";

type StepKey = "send" | "burn" | "observe" | "attest" | "submit" | "mint";

type Step = {
  key: StepKey;
  side: "src" | "circle" | "dst";
  label: { ko: string; en: string };
  detail: { ko: string; en: string };
};

const STEPS: Step[] = [
  {
    key: "send",
    side: "src",
    label: { ko: "출발 체인에서 시작", en: "Initiate on source" },
    detail: {
      en: "User calls depositForBurn on the source chain's TokenMessenger with the destination address and chain id.",
      ko: "사용자가 출발 체인의 TokenMessenger에 depositForBurn을 호출합니다. 도착 주소와 체인 ID를 인수로 넘깁니다.",
    },
  },
  {
    key: "burn",
    side: "src",
    label: { ko: "USDC 소각", en: "Burn USDC" },
    detail: {
      en: "The TokenMessenger burns the USDC and emits a MessageSent event containing the destination address, amount, and source-chain nonce.",
      ko: "TokenMessenger가 USDC를 소각하고 MessageSent 이벤트를 발행합니다. 도착 주소, 수량, 출발 체인 nonce가 담깁니다.",
    },
  },
  {
    key: "observe",
    side: "circle",
    label: { ko: "Circle 관찰", en: "Circle observes" },
    detail: {
      en: "Circle's Attestation Service watches every chain it supports. It sees the burn event and queues an attestation.",
      ko: "Circle의 Attestation Service가 지원 체인을 모두 관찰하고 있다가 소각 이벤트를 발견하면 증명을 큐에 넣습니다.",
    },
  },
  {
    key: "attest",
    side: "circle",
    label: { ko: "Attestation 서명", en: "Sign attestation" },
    detail: {
      en: "Circle signs the message hash with the Iris key. The signed attestation is fetched from the Iris API by the user or the dApp's backend.",
      ko: "Circle가 메시지 해시를 Iris 키로 서명합니다. 서명된 증명은 Iris API에서 사용자나 dApp 백엔드가 가져옵니다.",
    },
  },
  {
    key: "submit",
    side: "dst",
    label: { ko: "도착 체인에 제출", en: "Submit on destination" },
    detail: {
      en: "Anyone (typically the user or a relayer) calls receiveMessage on the destination chain with the message and attestation.",
      ko: "사용자나 릴레이어가 도착 체인의 receiveMessage에 메시지와 attestation을 함께 전달합니다. 누구든 호출할 수 있습니다.",
    },
  },
  {
    key: "mint",
    side: "dst",
    label: { ko: "USDC 발행", en: "Mint USDC" },
    detail: {
      en: "The MessageTransmitter verifies the Circle signature and mints the same amount of USDC to the destination address. Done.",
      ko: "MessageTransmitter가 Circle 서명을 검증한 뒤 같은 양의 USDC를 도착 주소로 발행합니다. 끝.",
    },
  },
];

type Chain = { id: string; label: string; tone: string };

const SOURCES: Chain[] = [
  { id: "eth", label: "Ethereum", tone: "#627eea" },
  { id: "base", label: "Base", tone: "#0052ff" },
  { id: "arb", label: "Arbitrum", tone: "#28a0f0" },
];

const DESTS: Chain[] = [
  { id: "sui", label: "Sui", tone: "var(--accent)" },
];

export function CctpFlow({ locale = "ko" }: { locale?: Locale }) {
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [source, setSource] = useState<Chain>(SOURCES[0]);
  const [dest] = useState<Chain>(DESTS[0]);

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
    }, 1800);
    return () => clearTimeout(t);
  }, [playing, step]);

  const L =
    locale === "ko"
      ? {
          header: "CCTP burn → attest → mint, 인터랙티브",
          play: "▶ 재생",
          playing: "재생 중…",
          reset: "초기화",
          source: "출발 체인",
          dest: "도착 체인",
          burnSide: "burn",
          attestSide: "attestation",
          mintSide: "mint",
        }
      : {
          header: "CCTP burn → attest → mint, interactive",
          play: "▶ Play",
          playing: "Playing…",
          reset: "Reset",
          source: "Source",
          dest: "Destination",
          burnSide: "burn",
          attestSide: "attestation",
          mintSide: "mint",
        };

  const current = STEPS[step];
  const sideAt = (key: StepKey) => STEPS.find((s) => s.key === key)?.side;
  const isPast = (key: StepKey) =>
    STEPS.findIndex((s) => s.key === key) <= step;

  return (
    <div className="not-prose my-8 rounded-2xl border border-line bg-surface-soft overflow-hidden">
      <div className="px-5 py-3 border-b border-line flex items-center justify-between flex-wrap gap-2">
        <div className="text-xs font-mono uppercase tracking-wider text-muted">
          {L.header}
        </div>
        <div className="flex items-center gap-2">
          <div className="flex gap-1 mr-2">
            {SOURCES.map((s) => (
              <button
                key={s.id}
                onClick={() => setSource(s)}
                className="px-2 py-0.5 text-[11px] font-mono rounded border"
                style={
                  source.id === s.id
                    ? { borderColor: s.tone, color: s.tone, background: s.tone + "22" }
                    : {
                        borderColor: "var(--line)",
                        color: "var(--muted)",
                      }
                }
              >
                {s.label}
              </button>
            ))}
          </div>
          <button
            onClick={() => {
              setStep(0);
              setPlaying(true);
            }}
            className="px-3 py-1 text-xs rounded-md border border-accent-border bg-accent-bg text-accent2 hover:bg-accent-bg-strong"
          >
            {playing ? L.playing : L.play}
          </button>
          <button
            onClick={() => {
              setStep(0);
              setPlaying(false);
            }}
            className="px-3 py-1 text-xs rounded-md border border-line text-muted hover:text-ink"
          >
            {L.reset}
          </button>
        </div>
      </div>

      {/* SVG flow */}
      <div className="px-5 pt-8 pb-5">
        <svg viewBox="0 0 720 220" className="w-full h-auto">
          {/* Source chain box */}
          <g>
            <rect
              x={20}
              y={70}
              width={170}
              height={80}
              rx={10}
              fill="var(--surface)"
              stroke={source.tone}
              strokeWidth={2}
            />
            <text x={105} y={92} textAnchor="middle" fontSize={11} fill="var(--muted)" fontFamily="JetBrains Mono">
              {L.source}
            </text>
            <text x={105} y={114} textAnchor="middle" fontSize={16} fill="var(--ink)" fontWeight={600}>
              {source.label}
            </text>
            <text x={105} y={134} textAnchor="middle" fontSize={11} fill={source.tone} fontFamily="JetBrains Mono">
              USDC
            </text>
            {/* Burn indicator */}
            {isPast("burn") && (
              <motion.text
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                x={105}
                y={158}
                textAnchor="middle"
                fontSize={10}
                fill="var(--bad)"
                fontFamily="JetBrains Mono"
              >
                🔥 {L.burnSide}
              </motion.text>
            )}
          </g>

          {/* Source → Circle arrow */}
          <Arrow x1={190} x2={270} y={110} active={isPast("burn") && !isPast("mint")} done={isPast("observe")} />

          {/* Circle box */}
          <g>
            <rect
              x={270}
              y={70}
              width={180}
              height={80}
              rx={10}
              fill="var(--surface)"
              stroke="var(--warm)"
              strokeWidth={2}
            />
            <text x={360} y={92} textAnchor="middle" fontSize={11} fill="var(--muted)" fontFamily="JetBrains Mono">
              Circle
            </text>
            <text x={360} y={114} textAnchor="middle" fontSize={14} fill="var(--ink)" fontWeight={600}>
              Attestation
            </text>
            <text x={360} y={130} textAnchor="middle" fontSize={11} fill="var(--warm)" fontFamily="JetBrains Mono">
              Iris API
            </text>
            {isPast("attest") && (
              <motion.text
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                x={360}
                y={158}
                textAnchor="middle"
                fontSize={10}
                fill="var(--good)"
                fontFamily="JetBrains Mono"
              >
                ✓ signed
              </motion.text>
            )}
          </g>

          {/* Circle → Dest arrow */}
          <Arrow x1={450} x2={530} y={110} active={isPast("attest") && !isPast("mint")} done={isPast("submit")} />

          {/* Dest chain box */}
          <g>
            <rect
              x={530}
              y={70}
              width={170}
              height={80}
              rx={10}
              fill="var(--surface)"
              stroke="var(--accent)"
              strokeWidth={2}
            />
            <text x={615} y={92} textAnchor="middle" fontSize={11} fill="var(--muted)" fontFamily="JetBrains Mono">
              {L.dest}
            </text>
            <text x={615} y={114} textAnchor="middle" fontSize={16} fill="var(--ink)" fontWeight={600}>
              {dest.label}
            </text>
            <text x={615} y={134} textAnchor="middle" fontSize={11} fill="var(--accent)" fontFamily="JetBrains Mono">
              Coin&lt;USDC&gt;
            </text>
            {isPast("mint") && (
              <motion.text
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                x={615}
                y={158}
                textAnchor="middle"
                fontSize={10}
                fill="var(--good)"
                fontFamily="JetBrains Mono"
              >
                ✨ minted
              </motion.text>
            )}
          </g>

          {/* Moving token blob */}
          <motion.g
            initial={false}
            animate={{
              cx:
                sideAt(current.key) === "src"
                  ? 105
                  : sideAt(current.key) === "circle"
                    ? 360
                    : 615,
              cy: 50,
            }}
            transition={{ type: "spring", bounce: 0.25, duration: 0.6 }}
          >
            <motion.circle r={10} fill="var(--accent)" />
            <motion.text
              y={4}
              textAnchor="middle"
              fontSize={9}
              fill="#fff"
              fontFamily="JetBrains Mono"
              fontWeight={700}
            >
              $
            </motion.text>
          </motion.g>
        </svg>
      </div>

      {/* Step list + detail */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-0 border-t border-line">
        <div className="md:col-span-2 border-b md:border-b-0 md:border-r border-line">
          {STEPS.map((s, i) => (
            <button
              key={s.key}
              onClick={() => setStep(i)}
              className={
                "w-full text-left px-4 py-2.5 border-b border-line-soft last:border-0 transition-colors " +
                (step === i
                  ? "bg-accent-bg"
                  : "hover:bg-surface")
              }
            >
              <div className="flex items-center gap-2">
                <span
                  className="h-4 w-4 rounded-full inline-flex items-center justify-center text-[9px] font-mono"
                  style={{
                    background: step === i ? "var(--accent)" : "var(--line)",
                    color: step === i ? "#fff" : "var(--muted)",
                  }}
                >
                  {i + 1}
                </span>
                <span
                  className={
                    "text-[12px] " +
                    (step === i ? "text-ink font-medium" : "text-inkSoft")
                  }
                >
                  {s.label[locale]}
                </span>
              </div>
            </button>
          ))}
        </div>
        <div className="md:col-span-3 p-5 min-h-[140px]">
          <AnimatePresence mode="wait">
            <motion.div
              key={step}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.2 }}
            >
              <div className="text-[11px] font-mono uppercase tracking-wider text-accent2 mb-2">
                {locale === "ko" ? `단계 ${step + 1}` : `Step ${step + 1}`}
              </div>
              <div className="text-ink font-medium mb-2">
                {current.label[locale]}
              </div>
              <p className="text-sm text-muted leading-relaxed">
                {current.detail[locale]}
              </p>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}

function Arrow({
  x1,
  x2,
  y,
  active,
  done,
}: {
  x1: number;
  x2: number;
  y: number;
  active: boolean;
  done: boolean;
}) {
  const color = done ? "var(--good)" : active ? "var(--accent)" : "var(--line)";
  return (
    <g>
      <line
        x1={x1}
        x2={x2 - 8}
        y1={y}
        y2={y}
        stroke={color}
        strokeWidth={2}
        strokeDasharray={done ? "0" : active ? "0" : "4 4"}
      />
      <polygon
        points={`${x2 - 8},${y - 5} ${x2},${y} ${x2 - 8},${y + 5}`}
        fill={color}
      />
    </g>
  );
}
