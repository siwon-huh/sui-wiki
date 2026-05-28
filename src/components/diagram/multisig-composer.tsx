"use client";

import { useMemo, useState } from "react";
import { motion, Reorder } from "framer-motion";
import type { Locale } from "@/i18n/locale";

type SchemeId = "ed25519" | "secp256k1" | "secp256r1" | "zklogin" | "passkey";

type Scheme = {
  id: SchemeId;
  short: string;
  label: { ko: string; en: string };
  tone: string;
  flag: string;
};

const SCHEMES: Scheme[] = [
  {
    id: "ed25519",
    short: "Ed",
    label: { ko: "Ed25519 (시드 문구)", en: "Ed25519 (mnemonic)" },
    tone: "var(--accent)",
    flag: "0x00",
  },
  {
    id: "secp256k1",
    short: "K1",
    label: { ko: "Secp256k1 (이더 키)", en: "Secp256k1 (Ether-like)" },
    tone: "var(--warm)",
    flag: "0x01",
  },
  {
    id: "secp256r1",
    short: "R1",
    label: { ko: "Secp256r1 (P-256)", en: "Secp256r1 (P-256)" },
    tone: "var(--purple)",
    flag: "0x02",
  },
  {
    id: "zklogin",
    short: "zk",
    label: { ko: "zkLogin (OAuth)", en: "zkLogin (OAuth)" },
    tone: "var(--good)",
    flag: "0x05",
  },
  {
    id: "passkey",
    short: "Pk",
    label: { ko: "Passkey (디바이스)", en: "Passkey (device)" },
    tone: "var(--bad)",
    flag: "0x06",
  },
];

type Slot = { uid: string; scheme: SchemeId; weight: number };

const STARTING_SLOTS: Slot[] = [
  { uid: "a", scheme: "zklogin", weight: 1 },
  { uid: "b", scheme: "passkey", weight: 1 },
];

// 결정론적 가짜 주소: scheme + threshold + weight 합의 해시 일부 흉내
function fakeAddress(slots: Slot[], threshold: number): string {
  const seed = slots
    .map((s) => `${s.scheme}:${s.weight}`)
    .join("|") + `|${threshold}`;
  let h1 = 0xa11ce ^ threshold * 7919;
  let h2 = 0;
  for (let i = 0; i < seed.length; i++) {
    h1 = (h1 * 31 + seed.charCodeAt(i)) >>> 0;
    h2 = (h2 * 17 + seed.charCodeAt(i)) >>> 0;
  }
  const a = h1.toString(16).padStart(8, "0").slice(0, 4);
  const b = h2.toString(16).padStart(8, "0").slice(0, 4);
  return `0x${a}…${b}`;
}

export function MultisigComposer({ locale = "ko" }: { locale?: Locale }) {
  const [slots, setSlots] = useState<Slot[]>(STARTING_SLOTS);
  const [threshold, setThreshold] = useState(2);

  const totalWeight = useMemo(
    () => slots.reduce((s, x) => s + x.weight, 0),
    [slots],
  );
  const valid = threshold <= totalWeight && threshold >= 1 && slots.length >= 2;
  const address = fakeAddress(slots, threshold);

  const L =
    locale === "ko"
      ? {
          header: "멀티시그 조합 빌더",
          slotsHeader: "슬롯",
          add: "+ 슬롯 추가",
          remove: "삭제",
          weight: "가중치",
          threshold: "임계값",
          of: "/",
          summary: "결과 주소",
          flagNote: "flag",
          validHint: "이 조합으로 32바이트 주소가 결정론적으로 유도됩니다.",
          invalidHint: "임계값은 1 이상, 총 가중치 이하여야 하고 슬롯이 2개 이상 필요합니다.",
          schemeSelect: "방식",
          example: "예시 시나리오",
          examples: [
            { label: "구글 + 디바이스 2-of-2", apply: { slots: ["zklogin", "passkey"], weight: [1, 1], threshold: 2 } },
            { label: "Ed + zkLogin + 디바이스 2-of-3", apply: { slots: ["ed25519", "zklogin", "passkey"], weight: [1, 1, 1], threshold: 2 } },
            { label: "기업 4-of-7 (Ed)", apply: { slots: ["ed25519", "ed25519", "ed25519", "ed25519", "ed25519", "ed25519", "ed25519"], weight: [1, 1, 1, 1, 1, 1, 1], threshold: 4 } },
          ],
        }
      : {
          header: "Multisig composer",
          slotsHeader: "Slots",
          add: "+ Add slot",
          remove: "Remove",
          weight: "Weight",
          threshold: "Threshold",
          of: "of",
          summary: "Derived address",
          flagNote: "flag",
          validHint: "This combination deterministically derives a 32-byte address.",
          invalidHint: "Threshold must be between 1 and total weight, and at least two slots are required.",
          schemeSelect: "Scheme",
          example: "Example presets",
          examples: [
            { label: "Google + device, 2-of-2", apply: { slots: ["zklogin", "passkey"], weight: [1, 1], threshold: 2 } },
            { label: "Ed + zkLogin + device, 2-of-3", apply: { slots: ["ed25519", "zklogin", "passkey"], weight: [1, 1, 1], threshold: 2 } },
            { label: "Corporate 4-of-7 Ed", apply: { slots: ["ed25519", "ed25519", "ed25519", "ed25519", "ed25519", "ed25519", "ed25519"], weight: [1, 1, 1, 1, 1, 1, 1], threshold: 4 } },
          ],
        };

  function addSlot() {
    if (slots.length >= 10) return;
    setSlots([
      ...slots,
      { uid: Math.random().toString(36).slice(2, 8), scheme: "ed25519", weight: 1 },
    ]);
  }

  function setSlotScheme(uid: string, scheme: SchemeId) {
    setSlots((s) => s.map((x) => (x.uid === uid ? { ...x, scheme } : x)));
  }

  function setSlotWeight(uid: string, weight: number) {
    setSlots((s) => s.map((x) => (x.uid === uid ? { ...x, weight } : x)));
  }

  function removeSlot(uid: string) {
    if (slots.length <= 2) return;
    setSlots((s) => s.filter((x) => x.uid !== uid));
  }

  function applyPreset(p: { slots: string[]; weight: number[]; threshold: number }) {
    setSlots(
      p.slots.map((sc, i) => ({
        uid: `p-${i}-${Math.random().toString(36).slice(2, 6)}`,
        scheme: sc as SchemeId,
        weight: p.weight[i] ?? 1,
      })),
    );
    setThreshold(p.threshold);
  }

  return (
    <div className="not-prose my-8 rounded-2xl border border-line bg-surface-soft overflow-hidden">
      <div className="px-5 py-3 border-b border-line flex items-center justify-between flex-wrap gap-2">
        <div className="text-xs font-mono uppercase tracking-wider text-muted">
          {L.header}
        </div>
        <div className="flex flex-wrap gap-1">
          {L.examples.map((p) => (
            <button
              key={p.label}
              onClick={() => applyPreset(p.apply)}
              className="text-[11px] font-mono px-2 py-0.5 rounded border border-line text-muted hover:text-ink hover:border-accent-border"
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-5">
        {/* Slots editor */}
        <div className="md:col-span-3 p-5 border-b md:border-b-0 md:border-r border-line">
          <div className="flex items-baseline justify-between mb-3">
            <div className="text-[11px] font-mono uppercase text-muted">
              {L.slotsHeader} ({slots.length})
            </div>
            <button
              onClick={addSlot}
              disabled={slots.length >= 10}
              className="text-[11px] font-mono px-2 py-0.5 rounded border border-accent-border text-accent2 hover:bg-accent-bg disabled:opacity-40"
            >
              {L.add}
            </button>
          </div>

          <Reorder.Group axis="y" values={slots} onReorder={setSlots} className="space-y-2">
            {slots.map((slot) => {
              const scheme = SCHEMES.find((s) => s.id === slot.scheme)!;
              return (
                <Reorder.Item
                  key={slot.uid}
                  value={slot}
                  className="rounded-lg border border-line bg-bg p-3 cursor-grab active:cursor-grabbing"
                >
                  <div className="flex items-center gap-3 flex-wrap">
                    <div
                      className="h-8 w-8 flex-none rounded-full inline-flex items-center justify-center text-[11px] font-mono font-bold text-white"
                      style={{ background: scheme.tone }}
                    >
                      {scheme.short}
                    </div>
                    <select
                      value={slot.scheme}
                      onChange={(e) =>
                        setSlotScheme(slot.uid, e.target.value as SchemeId)
                      }
                      className="text-[12px] font-mono bg-surface border border-line rounded px-2 py-1 text-ink"
                    >
                      {SCHEMES.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.label[locale]}
                        </option>
                      ))}
                    </select>
                    <div className="flex items-center gap-1 ml-auto">
                      <span className="text-[11px] font-mono text-muted">
                        {L.weight}
                      </span>
                      <input
                        type="number"
                        min={1}
                        max={9}
                        value={slot.weight}
                        onChange={(e) =>
                          setSlotWeight(slot.uid, Math.max(1, Math.min(9, Number(e.target.value))))
                        }
                        className="w-12 text-[12px] font-mono bg-surface border border-line rounded px-2 py-1 text-ink"
                      />
                    </div>
                    <button
                      onClick={() => removeSlot(slot.uid)}
                      disabled={slots.length <= 2}
                      className="text-[11px] text-muted hover:text-bad disabled:opacity-30"
                      aria-label={L.remove}
                    >
                      ×
                    </button>
                  </div>
                </Reorder.Item>
              );
            })}
          </Reorder.Group>

          <div className="mt-4 pt-4 border-t border-line">
            <div className="flex items-baseline justify-between mb-2">
              <label className="text-sm text-ink">{L.threshold}</label>
              <span className="text-[11px] font-mono text-muted">
                {threshold} {L.of} {totalWeight}
              </span>
            </div>
            <input
              type="range"
              min={1}
              max={Math.max(1, totalWeight)}
              value={threshold}
              onChange={(e) => setThreshold(Number(e.target.value))}
              className="w-full accent-current"
              style={{ color: "var(--accent)" }}
            />
          </div>
        </div>

        {/* Output */}
        <div className="md:col-span-2 p-5 bg-bg">
          <div className="text-[11px] font-mono uppercase text-muted mb-2">
            {L.summary}
          </div>

          <motion.div
            key={address + (valid ? "v" : "i")}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2 }}
            className="font-mono text-base text-ink mb-1 break-all"
          >
            {valid ? address : "—"}
          </motion.div>
          <div className="text-[11px] font-mono text-muted mb-4">
            {L.flagNote} 0x03 (multisig)
          </div>

          <div className="rounded-lg border border-line bg-surface-soft p-3 mb-4">
            <div className="text-[11px] font-mono uppercase text-muted mb-2">
              blake2b
            </div>
            <pre className="text-[11px] font-mono text-accent2 leading-relaxed overflow-x-auto">
{`0x03
${slots
  .map((s) => {
    const sc = SCHEMES.find((x) => x.id === s.scheme)!;
    return `  ${sc.flag} ${sc.short.padEnd(2)}  w=${s.weight}`;
  })
  .join("\n")}
threshold = ${threshold}`}
            </pre>
          </div>

          <p
            className="text-[12px] leading-relaxed"
            style={{ color: valid ? "var(--good)" : "var(--warm)" }}
          >
            {valid ? L.validHint : L.invalidHint}
          </p>
        </div>
      </div>
    </div>
  );
}
