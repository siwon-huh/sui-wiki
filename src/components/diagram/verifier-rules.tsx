"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import type { Locale } from "@/i18n/locale";

type Rule = {
  id: string;
  label: { ko: string; en: string };
  code: string;
  passes: boolean;
  reason: { ko: string; en: string };
  highlight?: [number, number]; // [start char, end char] within `code`
};

const RULES: Rule[] = [
  {
    id: "drop-no-drop",
    label: { ko: "drop이 없는 값을 그냥 떨구기", en: "Drop a value without the drop ability" },
    code: `public fun bad() {
    let coin = Coin<SUI> { id, balance };
    // <- function returns, coin never consumed
}`,
    passes: false,
    reason: {
      en: "Coin lacks drop. Returning from a function with it on the stack is forbidden. You must transfer, store, or destructure it.",
      ko: "Coin은 drop이 없습니다. 함수가 끝날 때 스택에 남아 있으면 컴파일이 안 됩니다. 전송하거나, 저장하거나, 분해해야 합니다.",
    },
  },
  {
    id: "copy-no-copy",
    label: { ko: "copy가 없는 값 복제", en: "Copy a value without the copy ability" },
    code: `public fun bad(c: Coin<SUI>): (Coin<SUI>, Coin<SUI>) {
    (c, c)   // <- can't duplicate Coin
}`,
    passes: false,
    reason: {
      en: "Move's linear type system. Coin has no copy, so using c twice is rejected at link time.",
      ko: "Move의 선형 타입 시스템. Coin은 copy가 없으니 c를 두 번 쓰는 패턴이 링크 단계에서 거절됩니다.",
    },
  },
  {
    id: "borrow-conflict",
    label: { ko: "동시 가변/불변 차용", en: "Simultaneous mutable and immutable borrow" },
    code: `public fun bad(v: &mut vector<u64>): u64 {
    let a = &v[0];
    let _ = v.push_back(1);
    *a               // a was borrowed read-only, push needs &mut on v
}`,
    passes: false,
    reason: {
      en: "While `a` borrows v immutably, the verifier won't let push_back take &mut v. Classic borrow-checker rejection.",
      ko: "`a`가 v를 불변으로 빌리는 동안 push_back이 &mut v를 가져갈 수 없습니다. 전형적인 차용 검사기 거절.",
    },
  },
  {
    id: "store-without-store",
    label: { ko: "store 없는 값을 필드로 저장", en: "Store a value lacking store into a field" },
    code: `public struct Vault has key {
    id: UID,
    secret: HotPotato,   // <- HotPotato has no abilities
}`,
    passes: false,
    reason: {
      en: "A field's type must have store. HotPotato has no abilities, so it cannot sit inside another struct.",
      ko: "필드의 타입은 store가 있어야 합니다. HotPotato는 아무 능력도 없어 다른 구조체 안에 들어갈 수 없습니다.",
    },
  },
  {
    id: "ok-transfer",
    label: { ko: "transfer로 객체를 소비", en: "Consume an object via transfer" },
    code: `public fun ok(coin: Coin<SUI>, to: address) {
    transfer::public_transfer(coin, to);
    // coin consumed; function ends cleanly
}`,
    passes: true,
    reason: {
      en: "Coin was transferred, so it is consumed by the call. No leftover, no copy, all good.",
      ko: "Coin이 transfer로 소비됐습니다. 남는 값도 없고 복제도 없으니 컴파일 통과.",
    },
  },
  {
    id: "ok-destructure",
    label: { ko: "분해해서 UID 삭제", en: "Destructure and delete the UID" },
    code: `public fun ok(sword: Sword) {
    let Sword { id, damage: _, durability: _ } = sword;
    object::delete(id);
}`,
    passes: true,
    reason: {
      en: "Fields are pattern-bound and dropped where they have drop. The UID is the only non-drop part and is explicitly deleted.",
      ko: "필드들이 패턴으로 바인딩되고, drop이 있으면 자동 해소됩니다. drop이 없는 UID만 명시적으로 삭제하면 끝.",
    },
  },
  {
    id: "ok-hot-potato",
    label: { ko: "핫포테이토를 같은 PTB에서 소비", en: "Hot potato consumed within a PTB" },
    code: `public fun borrow(p: &mut Pool): (Coin<USDC>, Receipt);
public fun repay(p: &mut Pool, c: Coin<USDC>, r: Receipt);
// PTB:
//   let (coin, receipt) = borrow(pool);
//   ...                                  // any logic
//   repay(pool, coin, receipt);          // receipt consumed`,
    passes: true,
    reason: {
      en: "Receipt has no abilities. The verifier checks that every code path that produces one consumes one. The PTB threads it through.",
      ko: "Receipt는 능력이 없습니다. 검증기는 모든 경로에서 만들면 반드시 소비되도록 강제합니다. PTB가 이를 연결해 줍니다.",
    },
  },
];

export function VerifierRules({ locale = "ko" }: { locale?: Locale }) {
  const [selected, setSelected] = useState<string>(RULES[0].id);
  const rule = RULES.find((r) => r.id === selected)!;

  const L =
    locale === "ko"
      ? { header: "Move 검증기 · 어떤 패턴이 거절되는가", reason: "이유", code: "코드" }
      : { header: "Move verifier, what gets rejected", reason: "Reason", code: "Code" };

  return (
    <div className="not-prose my-8 rounded-2xl border border-line bg-surface-soft overflow-hidden">
      <div className="px-5 py-3 border-b border-line">
        <div className="text-xs font-mono uppercase tracking-wider text-muted">
          {L.header}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-5">
        <div className="md:col-span-2 border-b md:border-b-0 md:border-r border-line">
          {RULES.map((r) => (
            <button
              key={r.id}
              onClick={() => setSelected(r.id)}
              className={
                "w-full text-left px-4 py-2.5 border-b border-line-soft last:border-0 transition-colors " +
                (selected === r.id ? "bg-accent-bg" : "hover:bg-surface")
              }
            >
              <div className="flex items-center gap-2">
                <span
                  className="h-5 w-5 rounded-full inline-flex items-center justify-center text-[10px] font-mono"
                  style={{
                    background: r.passes ? "var(--good)" : "var(--bad)",
                    color: "#fff",
                  }}
                >
                  {r.passes ? "✓" : "✗"}
                </span>
                <span
                  className={
                    "text-[12.5px] " +
                    (selected === r.id ? "text-ink font-medium" : "text-inkSoft")
                  }
                >
                  {r.label[locale]}
                </span>
              </div>
            </button>
          ))}
        </div>

        <div className="md:col-span-3 p-5 bg-bg">
          <motion.div
            key={selected}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2 }}
          >
            <div className="text-[11px] font-mono uppercase text-muted mb-2">
              {L.code}
            </div>
            <pre
              className="text-[12px] font-mono bg-surface-soft border rounded-lg p-3 overflow-x-auto leading-relaxed"
              style={{
                color: "var(--accent2)",
                borderColor: rule.passes ? "var(--good-border)" : "var(--bad-border)",
              }}
            >
              {rule.code}
            </pre>

            <div className="mt-4">
              <div
                className="text-[11px] font-mono uppercase mb-1"
                style={{ color: rule.passes ? "var(--good)" : "var(--bad)" }}
              >
                {rule.passes ? "✓ accepts" : "✗ rejects"} · {L.reason}
              </div>
              <p className="text-sm text-inkSoft leading-relaxed">
                {rule.reason[locale]}
              </p>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
