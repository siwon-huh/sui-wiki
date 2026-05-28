"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import type { Locale } from "@/i18n/locale";

type Ability = "copy" | "drop" | "store" | "key";

type Rule = {
  id: string;
  label: { ko: string; en: string };
  test: (abs: Set<Ability>) => "ok" | "no";
  reason?: { ko: string; en: string };
};

const RULES: Rule[] = [
  {
    id: "copy",
    label: {
      en: "Implicit copy is allowed",
      ko: "암묵적 복제가 가능하다",
    },
    test: (a) => (a.has("copy") ? "ok" : "no"),
  },
  {
    id: "drop",
    label: {
      en: "Discard without destructure is allowed",
      ko: "구조 분해 없이 버릴 수 있다",
    },
    test: (a) => (a.has("drop") ? "ok" : "no"),
  },
  {
    id: "store-in-struct",
    label: {
      en: "Can be stored inside another struct's field",
      ko: "다른 구조체의 필드로 저장할 수 있다",
    },
    test: (a) => (a.has("store") ? "ok" : "no"),
  },
  {
    id: "top-level-object",
    label: {
      en: "Top-level on-chain object (has UID, transferable)",
      ko: "최상위 온체인 객체 (UID 보유, 전송 가능)",
    },
    test: (a) => (a.has("key") ? "ok" : "no"),
  },
  {
    id: "public-transfer",
    label: {
      en: "transfer::public_transfer works outside defining module",
      ko: "정의 모듈 밖에서도 public_transfer 가능",
    },
    test: (a) => (a.has("key") && a.has("store") ? "ok" : "no"),
    reason: {
      en: "Public transfer requires both key and store.",
      ko: "public_transfer는 key와 store가 모두 필요합니다.",
    },
  },
  {
    id: "hot-potato",
    label: {
      en: "Is a hot potato (forces consumption in same PTB)",
      ko: "핫포테이토다 (같은 PTB에서 소비 강제)",
    },
    test: (a) => (a.size === 0 ? "ok" : "no"),
    reason: {
      en: "Hot potatoes have no abilities at all.",
      ko: "핫포테이토는 아무 능력도 갖지 않습니다.",
    },
  },
];

type Preset = {
  id: string;
  name: string;
  abilities: Ability[];
  description: { ko: string; en: string };
};

const PRESETS: Preset[] = [
  {
    id: "object",
    name: "key + store",
    abilities: ["key", "store"],
    description: {
      en: "A transferable on-chain object (Sword, NFT, Coin). The default.",
      ko: "전송 가능한 온체인 객체 (Sword, NFT, Coin). 기본형.",
    },
  },
  {
    id: "field-only",
    name: "store",
    abilities: ["store"],
    description: {
      en: "Lives inside another object only. No independent identity.",
      ko: "다른 객체 안에만 사는 값. 독립된 정체성이 없습니다.",
    },
  },
  {
    id: "primitive",
    name: "copy + drop + store",
    abilities: ["copy", "drop", "store"],
    description: {
      en: "Primitive-like value: u64, bool, address. Free to copy and discard.",
      ko: "프리미티브 값: u64, bool, address. 복사도 드롭도 자유롭습니다.",
    },
  },
  {
    id: "witness",
    name: "drop",
    abilities: ["drop"],
    description: {
      en: "A witness or event. Used once, then thrown away.",
      ko: "witness나 이벤트. 한 번 쓰고 버립니다.",
    },
  },
  {
    id: "hot-potato",
    name: "(no abilities)",
    abilities: [],
    description: {
      en: "Hot potato: must be consumed by some function before the PTB ends.",
      ko: "핫포테이토: PTB가 끝나기 전에 어떤 함수가 반드시 소비해야 합니다.",
    },
  },
];

export function AbilityMatrix({ locale = "ko" }: { locale?: Locale }) {
  const [abilities, setAbilities] = useState<Set<Ability>>(
    new Set(["key", "store"]),
  );

  function toggle(a: Ability) {
    setAbilities((prev) => {
      const next = new Set(prev);
      if (next.has(a)) next.delete(a);
      else next.add(a);
      return next;
    });
  }

  function applyPreset(p: Preset) {
    setAbilities(new Set(p.abilities));
  }

  const L =
    locale === "ko"
      ? {
          header: "Move 능력(ability) 매트릭스",
          toggleHint: "능력을 클릭해 켜고 끄세요",
          presetHeader: "프리셋",
          declaration: "선언",
          empty: "(능력 없음, 핫포테이토)",
          consequences: "결과",
        }
      : {
          header: "Move ability matrix",
          toggleHint: "Click an ability to toggle",
          presetHeader: "Presets",
          declaration: "Declaration",
          empty: "(no abilities, hot potato)",
          consequences: "Consequences",
        };

  const declaration = abilities.size
    ? "has " + Array.from(abilities).sort().join(", ")
    : L.empty;

  const ABILITIES: Ability[] = ["copy", "drop", "store", "key"];

  const tone: Record<Ability, string> = {
    copy: "var(--accent)",
    drop: "var(--warm)",
    store: "var(--good)",
    key: "var(--purple)",
  };

  return (
    <div className="not-prose my-8 rounded-2xl border border-line bg-surface-soft overflow-hidden">
      <div className="px-5 py-3 border-b border-line flex items-center justify-between flex-wrap gap-2">
        <div className="text-xs font-mono uppercase tracking-wider text-muted">
          {L.header}
        </div>
        <div className="text-[11px] font-mono text-muted">{L.toggleHint}</div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-5">
        {/* Ability toggles */}
        <div className="md:col-span-2 p-5 border-b md:border-b-0 md:border-r border-line">
          <div className="grid grid-cols-2 gap-2 mb-5">
            {ABILITIES.map((a) => {
              const on = abilities.has(a);
              return (
                <button
                  key={a}
                  onClick={() => toggle(a)}
                  className="relative rounded-lg border p-3 text-left transition-all"
                  style={{
                    borderColor: on ? tone[a] : "var(--line)",
                    background: on
                      ? `color-mix(in srgb, ${tone[a]} 10%, var(--bg))`
                      : "var(--bg)",
                  }}
                >
                  <div className="flex items-center gap-2 mb-1">
                    <motion.div
                      animate={{ scale: on ? 1 : 0.6, opacity: on ? 1 : 0.4 }}
                      className="h-3 w-3 rounded-full"
                      style={{ background: tone[a] }}
                    />
                    <span
                      className="font-mono text-[13px] font-semibold"
                      style={{ color: on ? tone[a] : "var(--muted)" }}
                    >
                      {a}
                    </span>
                  </div>
                  <p className="text-[11px] text-muted leading-snug">
                    {abilityDesc(a, locale)}
                  </p>
                </button>
              );
            })}
          </div>

          <div className="pt-4 border-t border-line">
            <div className="text-[11px] font-mono uppercase text-muted mb-2">
              {L.presetHeader}
            </div>
            <div className="flex flex-wrap gap-1">
              {PRESETS.map((p) => (
                <button
                  key={p.id}
                  onClick={() => applyPreset(p)}
                  className="text-[11px] font-mono px-2 py-1 rounded border border-line text-muted hover:text-ink hover:border-accent-border"
                  title={p.description[locale]}
                >
                  {p.name}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Declaration + consequences */}
        <div className="md:col-span-3 p-5 bg-bg">
          <div className="text-[11px] font-mono uppercase text-muted mb-2">
            {L.declaration}
          </div>
          <motion.pre
            key={declaration}
            initial={{ opacity: 0, y: 3 }}
            animate={{ opacity: 1, y: 0 }}
            className="font-mono text-[13px] text-accent2 bg-surface-soft border border-line rounded-lg p-3 mb-5 overflow-x-auto"
          >{`public struct MyType ${declaration} {
    // …
}`}</motion.pre>

          <div className="text-[11px] font-mono uppercase text-muted mb-2">
            {L.consequences}
          </div>
          <div className="space-y-1.5">
            {RULES.map((r) => {
              const result = r.test(abilities);
              const ok = result === "ok";
              return (
                <motion.div
                  key={r.id}
                  layout
                  className={cn(
                    "flex items-center gap-3 text-[12.5px] px-3 py-2 rounded-md border",
                  )}
                  style={{
                    borderColor: ok ? "var(--good-border)" : "var(--bad-border)",
                    background: ok ? "var(--good-bg)" : "var(--bad-bg)",
                  }}
                >
                  <span
                    className="font-mono text-[11px] inline-flex items-center justify-center h-5 w-5 rounded-full"
                    style={{
                      background: ok ? "var(--good)" : "var(--bad)",
                      color: "#fff",
                    }}
                  >
                    {ok ? "✓" : "✗"}
                  </span>
                  <span className="text-inkSoft">{r.label[locale]}</span>
                </motion.div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

function abilityDesc(a: Ability, locale: Locale): string {
  if (locale === "ko") {
    switch (a) {
      case "copy":  return "값을 암묵적으로 복사 가능";
      case "drop":  return "구조 분해 없이 버릴 수 있음";
      case "store": return "다른 구조체에 저장 가능";
      case "key":   return "최상위 객체 (UID 보유)";
    }
  }
  switch (a) {
    case "copy":  return "Implicitly duplicable";
    case "drop":  return "Discardable without destructure";
    case "store": return "Storable inside another struct";
    case "key":   return "Top-level object with a UID";
  }
}
