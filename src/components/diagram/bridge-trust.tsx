"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import type { Locale } from "@/i18n/locale";

type Model = "validator" | "optimistic" | "zk" | "native";

type ModelInfo = {
  rank: 1 | 2 | 3 | 4; // 1 = weakest trust assumption to 4 = strongest
  label: { ko: string; en: string };
  who: { ko: string; en: string };
  break: { ko: string; en: string };
  latency: { ko: string; en: string };
  cost: { ko: string; en: string };
  examples: string[];
  tone: string;
};

const MODELS: Record<Model, ModelInfo> = {
  validator: {
    rank: 1,
    label: { ko: "외부 검증자 집합", en: "External validator set" },
    who: {
      en: "M of N validators run by the bridge team. Their signatures attest to source-chain events.",
      ko: "브리지 팀이 운영하는 N명 중 M명의 검증자. 그들의 서명이 출발 체인의 사건을 증언합니다.",
    },
    break: {
      en: "M validators collude or M keys leak. Most historical bridge hacks lived here.",
      ko: "M명이 짜고 들거나 M개의 키가 새면 끝. 역사적 브리지 해킹 대부분이 이 부류였습니다.",
    },
    latency: { ko: "수 분", en: "Minutes" },
    cost: { ko: "낮음", en: "Low" },
    examples: ["Wormhole 13/19", "Multichain", "Ronin 5/9"],
    tone: "var(--bad)",
  },
  optimistic: {
    rank: 2,
    label: { ko: "옵티미스틱 챌린지", en: "Optimistic challenge" },
    who: {
      en: "Anyone posts a message. During a challenge window, anyone can post a fraud proof. Silence means accepted.",
      ko: "아무나 메시지를 제출하고, 챌린지 기간 동안 누구든 사기 증명을 낼 수 있습니다. 침묵 = 인정.",
    },
    break: {
      en: "All honest watchers go silent during the window. Possible under censorship or active eclipse.",
      ko: "정직한 감시자 전원이 챌린지 기간 동안 침묵하면 사기 통과. 검열이나 eclipse 공격 시 가능.",
    },
    latency: { ko: "30분 ~ 7일", en: "30 min to 7 days" },
    cost: { ko: "중간", en: "Medium" },
    examples: ["Across", "Nomad (구)"],
    tone: "var(--warm)",
  },
  zk: {
    rank: 3,
    label: { ko: "ZK 증명", en: "ZK proof" },
    who: {
      en: "A succinct cryptographic proof that the source chain's consensus output is what we claim.",
      ko: "출발 체인의 합의 결과가 우리 주장과 같다는 사실의 간결한 암호학적 증명.",
    },
    break: {
      en: "The prover circuit has a bug or the proving key's trusted setup leaks (for SNARKs).",
      ko: "증명 회로에 버그가 있거나, SNARK라면 trusted setup이 새는 경우.",
    },
    latency: { ko: "10초 ~ 수 분", en: "10 s to minutes" },
    cost: { ko: "높음", en: "High" },
    examples: ["Succinct SP1", "ZK Light Client"],
    tone: "var(--accent)",
  },
  native: {
    rank: 4,
    label: { ko: "네이티브 light client", en: "Native light client" },
    who: {
      en: "Each chain runs the other's light client and verifies the other's consensus directly. No bridge-specific trust.",
      ko: "양쪽 체인이 상대의 light client를 직접 돌려 상대 합의를 검증. 브리지 고유의 신뢰가 없습니다.",
    },
    break: {
      en: "One of the two chains' consensus is itself compromised. Same risk profile as using that chain in the first place.",
      ko: "양쪽 체인 중 하나의 합의 자체가 뚫린 경우. 원래 그 체인을 쓰기로 한 위험과 동일.",
    },
    latency: { ko: "수 초", en: "Seconds" },
    cost: { ko: "매우 높음 (PoS만 가능)", en: "Very high (PoS only)" },
    examples: ["IBC (Cosmos)", "Polymer"],
    tone: "var(--good)",
  },
};

const ORDER: Model[] = ["validator", "optimistic", "zk", "native"];

export function BridgeTrust({ locale = "ko" }: { locale?: Locale }) {
  const [selected, setSelected] = useState<Model>("validator");
  const info = MODELS[selected];

  const L =
    locale === "ko"
      ? {
          header: "브리지 신뢰 사다리",
          weaker: "약한 신뢰 가정",
          stronger: "강한 신뢰 가정",
          who: "누가 증언하는가",
          break: "이 모델이 깨지는 조건",
          latency: "지연",
          cost: "비용",
          examples: "사례",
        }
      : {
          header: "Bridge trust ladder",
          weaker: "weaker trust assumption",
          stronger: "stronger trust assumption",
          who: "Who attests",
          break: "When this model breaks",
          latency: "Latency",
          cost: "Cost",
          examples: "Examples",
        };

  return (
    <div className="not-prose my-8 rounded-2xl border border-line bg-surface-soft overflow-hidden">
      <div className="px-5 py-3 border-b border-line">
        <div className="text-xs font-mono uppercase tracking-wider text-muted">
          {L.header}
        </div>
      </div>

      {/* Ladder */}
      <div className="px-5 py-6">
        <div className="flex items-center justify-between text-[10px] font-mono text-muted mb-3 px-1">
          <span>{L.weaker}</span>
          <span>{L.stronger}</span>
        </div>

        <div className="relative h-3 rounded-full bg-line mb-4 overflow-hidden">
          <div
            className="absolute inset-y-0 left-0 rounded-full"
            style={{
              background:
                "linear-gradient(to right, var(--bad), var(--warm), var(--accent), var(--good))",
              width: "100%",
            }}
          />
          {ORDER.map((m, i) => {
            const pos = ((i + 0.5) / ORDER.length) * 100;
            return (
              <button
                key={m}
                onClick={() => setSelected(m)}
                className="absolute -top-2 -translate-x-1/2 transition-transform"
                style={{ left: `${pos}%` }}
                aria-label={MODELS[m].label[locale]}
              >
                <motion.div
                  animate={{
                    scale: selected === m ? 1.4 : 1,
                  }}
                  className="rounded-full"
                  style={{
                    width: 14,
                    height: 14,
                    background: "var(--bg)",
                    border: `3px solid ${MODELS[m].tone}`,
                  }}
                />
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-4 gap-1">
          {ORDER.map((m) => (
            <button
              key={m}
              onClick={() => setSelected(m)}
              className="text-left p-2 rounded-md transition-colors"
              style={{
                background:
                  selected === m
                    ? `color-mix(in srgb, ${MODELS[m].tone} 10%, transparent)`
                    : "transparent",
              }}
            >
              <div
                className="text-[11px] font-mono uppercase tracking-wider"
                style={{ color: MODELS[m].tone }}
              >
                {MODELS[m].label[locale]}
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Detail card */}
      <motion.div
        key={selected}
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2 }}
        className="border-t border-line p-5 space-y-3"
        style={{ background: `color-mix(in srgb, ${info.tone} 4%, transparent)` }}
      >
        <div className="flex items-baseline justify-between flex-wrap gap-2">
          <div
            className="text-base font-semibold"
            style={{ color: info.tone }}
          >
            {info.label[locale]}
          </div>
          <div className="flex items-center gap-3 text-[11px] font-mono text-muted">
            <span>
              {L.latency}: <span className="text-ink">{info.latency[locale]}</span>
            </span>
            <span>
              {L.cost}: <span className="text-ink">{info.cost[locale]}</span>
            </span>
          </div>
        </div>

        <div>
          <div className="text-[11px] font-mono uppercase text-muted mb-1">
            {L.who}
          </div>
          <p className="text-sm text-inkSoft leading-relaxed">{info.who[locale]}</p>
        </div>

        <div>
          <div
            className="text-[11px] font-mono uppercase mb-1"
            style={{ color: info.tone }}
          >
            {L.break}
          </div>
          <p className="text-sm text-inkSoft leading-relaxed">{info.break[locale]}</p>
        </div>

        <div className="flex items-center gap-2 flex-wrap pt-1">
          <span className="text-[11px] font-mono text-muted">{L.examples}:</span>
          {info.examples.map((e) => (
            <span
              key={e}
              className="text-[11px] font-mono px-1.5 py-0.5 rounded border"
              style={{
                color: info.tone,
                borderColor: `color-mix(in srgb, ${info.tone} 40%, transparent)`,
                background: `color-mix(in srgb, ${info.tone} 8%, transparent)`,
              }}
            >
              {e}
            </span>
          ))}
        </div>
      </motion.div>
    </div>
  );
}
