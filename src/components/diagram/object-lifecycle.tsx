"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { Locale } from "@/i18n/locale";

type StageKey = "mint" | "mutate" | "transfer" | "wrap" | "unwrap" | "burn";

type Stage = {
  key: StageKey;
  label: { ko: string; en: string };
  detail: { ko: string; en: string };
  vDelta: number; // version delta
  ownerDelta?: "owner1" | "owner2" | "parent" | "owner1";
  storage: number; // running storage cost (MIST)
  rebate: number; // rebate at this step
};

const STAGES: Stage[] = [
  {
    key: "mint",
    label: { ko: "생성 (object::new)", en: "Create (object::new)" },
    detail: {
      en: "Mint a fresh UID, assemble the struct, send to owner. Storage cost grows by 76 MIST/byte.",
      ko: "새 UID를 만들고 구조체를 조립해 소유자에게 보냅니다. 객체 크기만큼 스토리지 비용이 잠깁니다 (바이트당 76 MIST).",
    },
    vDelta: 1,
    ownerDelta: "owner1",
    storage: 11_400,
    rebate: 0,
  },
  {
    key: "mutate",
    label: { ko: "변경 (mut ref)", en: "Mutate (&mut ref)" },
    detail: {
      en: "A function borrows &mut, edits fields. Version bumps. Storage delta usually small.",
      ko: "함수가 &mut로 빌려 필드를 고칩니다. 버전이 1 올라갑니다. 스토리지 변화는 보통 작습니다.",
    },
    vDelta: 1,
    ownerDelta: "owner1",
    storage: 11_700,
    rebate: 0,
  },
  {
    key: "transfer",
    label: { ko: "전송 (다른 주소로)", en: "Transfer (to another address)" },
    detail: {
      en: "transfer::public_transfer changes the owner. Version bumps. Storage cost unchanged.",
      ko: "transfer::public_transfer가 소유자를 바꿉니다. 버전이 1 올라가고 스토리지 비용은 그대로.",
    },
    vDelta: 1,
    ownerDelta: "owner2",
    storage: 11_700,
    rebate: 0,
  },
  {
    key: "wrap",
    label: { ko: "랩핑 (부모 객체로)", en: "Wrap (into a parent object)" },
    detail: {
      en: "Move into another object's field or as a dynamic object field. Top-level addressability is gone.",
      ko: "다른 객체의 필드나 dynamic object field로 들어갑니다. 최상위 주소성이 사라집니다.",
    },
    vDelta: 1,
    ownerDelta: "parent",
    storage: 12_000,
    rebate: 0,
  },
  {
    key: "unwrap",
    label: { ko: "언랩 (꺼내기)", en: "Unwrap (take it back out)" },
    detail: {
      en: "Take it out of the parent. Top-level address restored. Same object, new version.",
      ko: "부모에서 꺼냅니다. 최상위 주소성이 복원되고, 같은 객체 새 버전이 됩니다.",
    },
    vDelta: 1,
    ownerDelta: "owner1",
    storage: 11_700,
    rebate: 0,
  },
  {
    key: "burn",
    label: { ko: "삭제 (object::delete)", en: "Delete (object::delete)" },
    detail: {
      en: "Destructure the struct, call object::delete on the UID. The runtime pays back 99% of the storage cost as a rebate.",
      ko: "구조체를 분해하고 UID에 object::delete를 호출합니다. 런타임이 스토리지 비용의 99%를 환급으로 돌려줍니다.",
    },
    vDelta: 1,
    ownerDelta: undefined,
    storage: 0,
    rebate: 11_583, // 11_700 * 0.99
  },
];

export function ObjectLifecycle({ locale = "ko" }: { locale?: Locale }) {
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    if (!playing) return;
    const t = setTimeout(() => {
      setStep((s) => {
        if (s + 1 >= STAGES.length) {
          setPlaying(false);
          return STAGES.length - 1;
        }
        return s + 1;
      });
    }, 1500);
    return () => clearTimeout(t);
  }, [playing, step]);

  const stage = STAGES[step];
  const cumulativeVersion = STAGES.slice(0, step + 1).reduce(
    (v, s) => v + s.vDelta,
    0,
  );
  const cumulativeRebate = STAGES.slice(0, step + 1).reduce(
    (r, s) => r + s.rebate,
    0,
  );

  const L =
    locale === "ko"
      ? {
          header: "객체의 일생, 인터랙티브",
          play: "▶ 재생",
          playing: "재생 중…",
          reset: "초기화",
          versionLabel: "버전",
          ownerLabel: "소유자",
          storageLabel: "스토리지 잠금",
          rebateLabel: "누적 환급",
          stageLabel: "단계",
          gone: "삭제됨",
          parent: "Parent 객체",
        }
      : {
          header: "Object lifecycle, interactive",
          play: "▶ Play",
          playing: "Playing…",
          reset: "Reset",
          versionLabel: "Version",
          ownerLabel: "Owner",
          storageLabel: "Storage locked",
          rebateLabel: "Rebate so far",
          stageLabel: "Stage",
          gone: "Deleted",
          parent: "Parent object",
        };

  const w = 720;
  const h = 130;
  const stepCount = STAGES.length;

  function ownerColor(own?: string): string {
    if (!own) return "var(--bad)";
    if (own === "owner1") return "var(--accent)";
    if (own === "owner2") return "var(--warm)";
    return "var(--purple)"; // parent
  }

  return (
    <div className="not-prose my-8 rounded-2xl border border-line bg-surface-soft overflow-hidden">
      <div className="px-5 py-3 border-b border-line flex items-center justify-between flex-wrap gap-2">
        <div className="text-xs font-mono uppercase tracking-wider text-muted">
          {L.header}
        </div>
        <div className="flex items-center gap-2">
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

      {/* Timeline */}
      <div className="px-5 pt-6 pb-3">
        <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-auto">
          {/* baseline */}
          <line
            x1={40}
            x2={w - 40}
            y1={70}
            y2={70}
            stroke="var(--line)"
            strokeWidth={2}
          />

          {STAGES.map((s, i) => {
            const x = 40 + (i / (stepCount - 1)) * (w - 80);
            const active = i <= step;
            const isCurrent = i === step;
            const ownerCol = ownerColor(s.ownerDelta);
            return (
              <g key={s.key} onClick={() => setStep(i)} style={{ cursor: "pointer" }}>
                <motion.line
                  x1={x}
                  y1={62}
                  x2={x}
                  y2={78}
                  stroke={active ? "var(--accent)" : "var(--line)"}
                  strokeWidth={2}
                />
                <motion.circle
                  cx={x}
                  cy={70}
                  r={isCurrent ? 13 : 9}
                  fill={active ? ownerCol : "var(--surface)"}
                  stroke={active ? ownerCol : "var(--line)"}
                  strokeWidth={2}
                  animate={{
                    scale: isCurrent ? [1, 1.12, 1] : 1,
                  }}
                  transition={{ duration: 0.5 }}
                />
                <text
                  x={x}
                  y={73}
                  textAnchor="middle"
                  fontSize={10}
                  fill={active ? "#fff" : "var(--muted)"}
                  fontWeight={700}
                  pointerEvents="none"
                >
                  {i + 1}
                </text>
                <text
                  x={x}
                  y={100}
                  textAnchor="middle"
                  fontSize={10}
                  fill={isCurrent ? "var(--ink)" : "var(--muted)"}
                  fontFamily="JetBrains Mono"
                  pointerEvents="none"
                >
                  v{STAGES.slice(0, i + 1).reduce((v, x) => v + x.vDelta, 0)}
                </text>
                {s.key === "burn" && (
                  <text
                    x={x}
                    y={50}
                    textAnchor="middle"
                    fontSize={11}
                    fill="var(--bad)"
                    pointerEvents="none"
                  >
                    🔥
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>

      {/* State + storage card */}
      <div className="grid grid-cols-1 md:grid-cols-5 border-t border-line">
        <div className="md:col-span-3 p-5 border-b md:border-b-0 md:border-r border-line">
          <AnimatePresence mode="wait">
            <motion.div
              key={step}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.2 }}
            >
              <div className="text-[11px] font-mono uppercase tracking-wider text-accent2 mb-1">
                {L.stageLabel} {step + 1}
              </div>
              <div className="text-ink font-medium mb-2">{stage.label[locale]}</div>
              <p className="text-sm text-muted leading-relaxed">
                {stage.detail[locale]}
              </p>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* State panel */}
        <div className="md:col-span-2 p-5 bg-bg space-y-3">
          <div>
            <div className="text-[11px] font-mono uppercase text-muted mb-1">
              {L.ownerLabel}
            </div>
            <div className="flex items-center gap-2">
              <span
                className="h-3 w-3 rounded-full"
                style={{ background: ownerColor(stage.ownerDelta) }}
              />
              <span className="font-mono text-[13px] text-ink">
                {stage.key === "burn"
                  ? L.gone
                  : stage.ownerDelta === "parent"
                    ? L.parent
                    : stage.ownerDelta === "owner2"
                      ? "0xbob…"
                      : "0xa11ce…"}
              </span>
            </div>
          </div>

          <div>
            <div className="text-[11px] font-mono uppercase text-muted mb-1">
              {L.versionLabel}
            </div>
            <div className="font-mono text-[13px] text-ink">v{cumulativeVersion}</div>
          </div>

          <div>
            <div className="text-[11px] font-mono uppercase text-muted mb-1">
              {L.storageLabel}
            </div>
            <motion.div
              key={stage.storage}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="font-mono text-[13px]"
              style={{
                color: stage.storage === 0 ? "var(--good)" : "var(--warm)",
              }}
            >
              {stage.storage === 0
                ? "0 MIST"
                : `${stage.storage.toLocaleString()} MIST`}
            </motion.div>
          </div>

          <div>
            <div className="text-[11px] font-mono uppercase text-muted mb-1">
              {L.rebateLabel}
            </div>
            <motion.div
              key={cumulativeRebate}
              initial={{ scale: 0.95 }}
              animate={{ scale: 1 }}
              className="font-mono text-[13px]"
              style={{ color: "var(--good)" }}
            >
              {cumulativeRebate > 0
                ? `+ ${cumulativeRebate.toLocaleString()} MIST`
                : "0 MIST"}
            </motion.div>
          </div>
        </div>
      </div>
    </div>
  );
}
