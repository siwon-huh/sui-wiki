"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import type { Locale } from "@/i18n/locale";

type Mode = "owned" | "shared" | "immutable" | "wrapped";

const COPY: Record<
  Mode,
  { title: { ko: string; en: string }; desc: { ko: string; en: string }; rule: string }
> = {
  owned: {
    title: { ko: "소유 객체", en: "Owned" },
    desc: {
      en: "An owned object lives at a single address. Only that address can use it as an input. Transactions touching only owned objects bypass consensus and reach finality through the fast-path quorum alone.",
      ko: "소유 객체는 한 주소에 매달려 있습니다. 그 주소만 입력으로 쓸 수 있고, 소유 객체만 다루는 트랜잭션은 합의를 건너뛰고 빠른 경로(fast path)의 정족수만으로 완결됩니다.",
    },
    rule: "address → object (single-writer)",
  },
  shared: {
    title: { ko: "공유 객체", en: "Shared" },
    desc: {
      en: "A shared object can be used by anyone but is mutable. To agree on the order of mutations across validators, the transaction must pass through Mysticeti consensus.",
      ko: "공유 객체는 누구나 사용할 수 있고 변경도 가능합니다. 검증자 간 변경 순서를 맞추기 위해, 이 객체를 건드리는 트랜잭션은 반드시 Mysticeti 합의를 통과합니다.",
    },
    rule: "0x… → object (multi-writer)",
  },
  immutable: {
    title: { ko: "불변 객체", en: "Immutable" },
    desc: {
      en: "Once frozen with `transfer::freeze_object`, an object can never be mutated again. Anyone can read it without consensus. Published Move packages are immutable by construction.",
      ko: "`transfer::freeze_object`로 얼린 객체는 다시는 변경되지 않습니다. 합의 없이 누구나 읽을 수 있고, 배포된 Move 패키지는 본디 불변입니다.",
    },
    rule: "frozen, read-only, no consensus",
  },
  wrapped: {
    title: { ko: "랩핑(자식)", en: "Wrapped (child)" },
    desc: {
      en: "A wrapped object lives inside another struct's field. It loses its top-level addressability, so to use it you must reach through the parent. Dynamic object fields create the same relationship at runtime.",
      ko: "랩핑된 객체는 부모 구조체의 필드 안에 들어 있습니다. 최상위 주소성을 잃고, 사용하려면 부모를 거쳐야 합니다. 동적 객체 필드(dof)도 런타임에서 같은 관계를 만듭니다.",
    },
    rule: "parent.field → child",
  },
};

const COLORS: Record<Mode, string> = {
  owned: "#1e8af0",
  shared: "#bf5915",
  immutable: "#606974",
  wrapped: "#8250df",
};

export function OwnershipSpectrum({ locale = "ko" }: { locale?: Locale }) {
  const [mode, setMode] = useState<Mode>("owned");
  const color = COLORS[mode];

  return (
    <div className="not-prose my-8 rounded-2xl border border-line bg-surface-soft overflow-hidden">
      <div className="px-5 py-3 border-b border-line flex items-center justify-between flex-wrap gap-2">
        <div className="text-xs font-mono uppercase tracking-wider text-muted">
          {locale === "ko" ? "객체 소유권, 인터랙티브" : "Object ownership, interactive"}
        </div>
        <div className="flex gap-1">
          {(Object.keys(COPY) as Mode[]).map((m) => (
            <button
              key={m}
              onClick={() => setMode(m)}
              className={cn(
                "px-2.5 py-1 text-xs rounded-md border transition-colors",
                mode === m
                  ? "border-ink text-ink bg-surface2"
                  : "border-line text-muted hover:text-ink",
              )}
              style={mode === m ? { borderColor: COLORS[m], color: COLORS[m] } : {}}
            >
              {COPY[m].title[locale]}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-5 gap-0">
        <div className="md:col-span-3 p-6 border-b md:border-b-0 md:border-r border-line">
          <svg viewBox="0 0 360 240" className="w-full h-auto">
            <motion.g animate={{ opacity: mode === "immutable" ? 0.3 : 1 }}>
              <rect
                x={20}
                y={100}
                width={90}
                height={40}
                rx={6}
                fill="var(--surface)"
                stroke="var(--line)"
              />
              <text
                x={65}
                y={117}
                textAnchor="middle"
                fontSize={10}
                fill="var(--muted)"
                fontFamily="JetBrains Mono"
              >
                {mode === "shared"
                  ? locale === "ko"
                    ? "anyone"
                    : "anyone"
                  : locale === "ko"
                    ? "owner"
                    : "owner"}
              </text>
              <text
                x={65}
                y={132}
                textAnchor="middle"
                fontSize={9}
                fill="var(--accent)"
                fontFamily="JetBrains Mono"
              >
                0xa11ce…
              </text>
            </motion.g>

            <motion.line
              x1={110}
              y1={120}
              x2={mode === "wrapped" ? 200 : 230}
              y2={120}
              stroke={color}
              strokeWidth={2}
              animate={{ opacity: mode === "immutable" ? 0.2 : 1 }}
            />

            {mode === "wrapped" && (
              <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                <rect
                  x={200}
                  y={88}
                  width={70}
                  height={64}
                  rx={6}
                  fill="var(--surface)"
                  stroke={color}
                  strokeWidth={1.5}
                />
                <text x={235} y={108} textAnchor="middle" fontSize={10} fill="var(--ink)" fontWeight={600}>
                  Parent
                </text>
                <text x={235} y={123} textAnchor="middle" fontSize={9} fill="var(--muted)" fontFamily="JetBrains Mono">
                  child:
                </text>
                <text x={235} y={140} textAnchor="middle" fontSize={9} fill={color} fontFamily="JetBrains Mono">
                  Object
                </text>
              </motion.g>
            )}

            <motion.g
              animate={{
                x: mode === "wrapped" ? 80 : 30,
              }}
              transition={{ type: "spring", bounce: 0.2 }}
            >
              <rect
                x={230}
                y={mode === "wrapped" ? 92 : 90}
                width={mode === "wrapped" ? 56 : 90}
                height={mode === "wrapped" ? 56 : 60}
                rx={mode === "wrapped" ? 5 : 8}
                fill="var(--surface)"
                stroke={color}
                strokeWidth={2}
                strokeDasharray={mode === "immutable" ? "4 3" : "0"}
              />
              <text
                x={mode === "wrapped" ? 258 : 275}
                y={113}
                textAnchor="middle"
                fontSize={11}
                fill="var(--ink)"
                fontWeight={600}
              >
                Object
              </text>
              <text
                x={mode === "wrapped" ? 258 : 275}
                y={mode === "wrapped" ? 130 : 132}
                textAnchor="middle"
                fontSize={8}
                fill="var(--muted)"
                fontFamily="JetBrains Mono"
              >
                v{mode === "immutable" ? "*" : "12"}
              </text>
            </motion.g>

            <text x={180} y={200} textAnchor="middle" fontSize={11} fill={color} fontFamily="JetBrains Mono">
              {COPY[mode].rule}
            </text>
          </svg>
        </div>

        <div className="md:col-span-2 p-6">
          <div className="text-xs font-mono uppercase tracking-wider mb-2" style={{ color }}>
            {COPY[mode].title[locale]}
          </div>
          <p className="text-sm text-muted leading-relaxed">{COPY[mode].desc[locale]}</p>
        </div>
      </div>
    </div>
  );
}
