"use client";

import { useState } from "react";
import { motion, Reorder } from "framer-motion";
import type { Locale } from "@/i18n/locale";

type Cmd = {
  id: string;
  kind: "MoveCall" | "TransferObjects" | "SplitCoins" | "MergeCoins" | "MakeMoveVec" | "Publish";
  label: string;
  produces?: string;
  consumes?: string[];
  desc: { ko: string; en: string };
};

const START: Cmd[] = [
  {
    id: "1",
    kind: "SplitCoins",
    label: "SplitCoins(gas, [10_000])",
    produces: "coin_a",
    desc: {
      en: "Split off a 10 000 MIST coin from the gas object.",
      ko: "가스 객체에서 10 000 MIST짜리 코인 한 개를 떼어냅니다.",
    },
  },
  {
    id: "2",
    kind: "MoveCall",
    label: "deepbook::swap::market(coin_a, pool)",
    consumes: ["coin_a", "pool"],
    produces: "usdc",
    desc: {
      en: "Swap SUI for USDC via a DeepBook v3 market order.",
      ko: "DeepBook v3 시장가 주문으로 SUI를 USDC로 교환합니다.",
    },
  },
  {
    id: "3",
    kind: "MoveCall",
    label: "lending::deposit(usdc, market)",
    consumes: ["usdc", "market"],
    produces: "receipt",
    desc: {
      en: "Deposit the USDC into a money market and receive an iUSDC receipt object.",
      ko: "받은 USDC를 머니마켓에 예치하고 iUSDC 영수증 객체를 받습니다.",
    },
  },
  {
    id: "4",
    kind: "TransferObjects",
    label: "TransferObjects([receipt], 0xa11ce)",
    consumes: ["receipt"],
    desc: {
      en: "Send the receipt object to the user.",
      ko: "영수증 객체를 사용자에게 전송합니다.",
    },
  },
];

const COLOR: Record<Cmd["kind"], string> = {
  MoveCall: "#1e8af0",
  TransferObjects: "#bf5915",
  SplitCoins: "#8250df",
  MergeCoins: "#8250df",
  MakeMoveVec: "#1a7f37",
  Publish: "#9a6700",
};

export function PtbBuilder({ locale = "ko" }: { locale?: Locale }) {
  const [items, setItems] = useState<Cmd[]>(START);
  const [selected, setSelected] = useState<string>("1");
  const cur = items.find((i) => i.id === selected);

  const L = locale === "ko"
    ? {
        header: "Programmable Transaction Block, 드래그로 순서 바꾸기",
        reset: "초기화",
        atomic: "모든 명령은 원자적으로 실행됩니다. 하나라도 실패하면 그 이전 효과까지 전부 되돌립니다.",
        detail: "상세",
        flow: "결과 흐름",
      }
    : {
        header: "Programmable Transaction Block, drag to reorder",
        reset: "Reset",
        atomic: "All commands execute atomically. If any one aborts, every prior effect is rolled back.",
        detail: "Detail",
        flow: "Result flow",
      };

  return (
    <div className="not-prose my-8 rounded-2xl border border-line bg-surface-soft overflow-hidden">
      <div className="px-5 py-3 border-b border-line flex items-center justify-between">
        <div className="text-xs font-mono uppercase tracking-wider text-muted">{L.header}</div>
        <button
          onClick={() => setItems(START)}
          className="text-[11px] text-muted hover:text-ink"
        >
          {L.reset}
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-5">
        <div className="md:col-span-3 p-4 border-b md:border-b-0 md:border-r border-line">
          <Reorder.Group axis="y" values={items} onReorder={setItems} className="space-y-2">
            {items.map((cmd, idx) => (
              <Reorder.Item key={cmd.id} value={cmd} className="cursor-grab active:cursor-grabbing">
                <button
                  onClick={() => setSelected(cmd.id)}
                  className={
                    "w-full text-left rounded-lg border p-3 transition-colors " +
                    (selected === cmd.id
                      ? "bg-bg-overlay border-accent-border-strong"
                      : "bg-surface2/40 border-line hover:border-line")
                  }
                >
                  <div className="flex items-start gap-3">
                    <div
                      className="mt-0.5 h-5 w-5 flex-none rounded-full inline-flex items-center justify-center text-[10px] font-mono text-white"
                      style={{ background: COLOR[cmd.kind] }}
                    >
                      {idx}
                    </div>
                    <div className="min-w-0">
                      <div className="text-[10px] font-mono uppercase tracking-wider" style={{ color: COLOR[cmd.kind] }}>
                        {cmd.kind}
                      </div>
                      <div className="font-mono text-[13px] text-ink truncate">{cmd.label}</div>
                      <div className="text-[10px] font-mono text-muted mt-1">
                        {cmd.consumes && <>in: {cmd.consumes.join(", ")} </>}
                        {cmd.produces && <>/ out: {cmd.produces}</>}
                      </div>
                    </div>
                  </div>
                </button>
              </Reorder.Item>
            ))}
          </Reorder.Group>
          <div className="mt-3 text-[11px] text-muted">{L.atomic}</div>
        </div>

        <div className="md:col-span-2 p-5 bg-bg-glass">
          <motion.div key={cur?.id} initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }}>
            <div className="text-[11px] font-mono uppercase tracking-wider text-muted">{L.detail}</div>
            <div className="text-ink font-medium mt-1">{cur?.label}</div>
            <div className="text-sm text-muted leading-relaxed mt-3">{cur?.desc[locale]}</div>
          </motion.div>

          <div className="mt-5 pt-4 border-t border-line">
            <div className="text-[11px] font-mono uppercase text-muted mb-2">{L.flow}</div>
            <div className="space-y-1.5">
              {items.map((c, i) => (
                <div key={c.id} className="text-[11px] font-mono text-muted flex items-center gap-2">
                  <span className="text-accent2">[{i}]</span>
                  <span>{c.produces ?? "-"}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
