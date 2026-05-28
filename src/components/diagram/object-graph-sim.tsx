"use client";

import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import type { Locale } from "@/i18n/locale";

/* Freeform parallel-execution simulator.
   - A fixed palette of objects (some owned, some shared, some dynamic-field children)
   - User adds transactions, picks which objects each one touches
   - Scheduler computes parallel lanes + consensus serialization */

type ObjKind = "owned" | "shared" | "df";

type Obj = {
  id: string;
  kind: ObjKind;
  label: string;
  owner?: string; // for owned
};

const PALETTE: Obj[] = [
  { id: "coin_a",  kind: "owned",  label: "coin@alice", owner: "alice" },
  { id: "coin_b",  kind: "owned",  label: "coin@bob",   owner: "bob"   },
  { id: "coin_c",  kind: "owned",  label: "coin@carol", owner: "carol" },
  { id: "nft_a",   kind: "owned",  label: "nft@alice",  owner: "alice" },
  { id: "pool",    kind: "shared", label: "pool/SUI-USDC" },
  { id: "clock",   kind: "shared", label: "clock 0x6" },
  { id: "pool_df_t1", kind: "df", label: "pool.df[tick=4.92]" },
  { id: "pool_df_t2", kind: "df", label: "pool.df[tick=4.93]" },
];

type Tx = {
  id: string;
  touches: string[]; // object ids
  by: string;        // sender wallet shorthand
};

const STARTING: Tx[] = [
  { id: "tx1", touches: ["coin_a"], by: "alice" },
  { id: "tx2", touches: ["coin_b"], by: "bob" },
  { id: "tx3", touches: ["coin_c", "pool"], by: "carol" },
  { id: "tx4", touches: ["nft_a"], by: "alice" },
  { id: "tx5", touches: ["pool"], by: "alice" },
];

type Slot = {
  path: "fast" | "consensus";
  lane: number; // 0..3 for fast, special for consensus
  step: number;
};

function schedule(txs: Tx[], objIndex: Record<string, Obj>): Record<string, Slot> {
  const out: Record<string, Slot> = {};
  const lanes = 4;
  const laneClock = new Array(lanes).fill(0);

  // Track per-object last-use step for both fast-path and consensus.
  const lastUse: Record<string, number> = {};
  // Sender lock: same sender on same owned object must serialize too.
  const senderClock: Record<string, number> = {};
  let consensusClock = 0;

  for (const tx of txs) {
    const isFast = tx.touches.every((oid) => {
      const o = objIndex[oid];
      return o && o.kind === "owned";
    });

    if (isFast) {
      // earliest free lane
      let lane = 0;
      let best = laneClock[0];
      for (let i = 1; i < lanes; i++)
        if (laneClock[i] < best) { best = laneClock[i]; lane = i; }

      // also respect per-object and per-sender constraints
      let step = laneClock[lane];
      for (const oid of tx.touches) {
        if (lastUse[oid] != null) step = Math.max(step, lastUse[oid] + 1);
      }
      if (senderClock[tx.by] != null) step = Math.max(step, senderClock[tx.by] + 1);

      out[tx.id] = { path: "fast", lane, step };
      laneClock[lane] = step + 1;
      for (const oid of tx.touches) lastUse[oid] = step;
      senderClock[tx.by] = step;
    } else {
      // consensus path: serialize on any shared input
      let step = consensusClock;
      for (const oid of tx.touches) {
        const o = objIndex[oid];
        if (o && (o.kind === "shared" || o.kind === "df")) {
          if (lastUse[oid] != null) step = Math.max(step, lastUse[oid] + 1);
        }
      }
      out[tx.id] = { path: "consensus", lane: -1, step };
      for (const oid of tx.touches) lastUse[oid] = step;
      consensusClock = Math.max(consensusClock, step + 1);
    }
  }
  return out;
}

const COLORS = [
  "#1e8af0", "#bf5915", "#1a6f30", "#7c3aed",
  "#b8222b", "#0a4d96", "#8a5d00", "#6f3ad8",
];

export function ObjectGraphSim({ locale = "ko" }: { locale?: Locale }) {
  const [txs, setTxs] = useState<Tx[]>(STARTING);
  const [editingTx, setEditingTx] = useState<string | null>("tx1");

  const objIndex = useMemo(() => {
    const m: Record<string, Obj> = {};
    for (const o of PALETTE) m[o.id] = o;
    return m;
  }, []);

  const sched = useMemo(() => schedule(txs, objIndex), [txs, objIndex]);
  const maxStep = Math.max(0, ...Object.values(sched).map((s) => s.step)) + 1;
  const fastN = Object.values(sched).filter((s) => s.path === "fast").length;
  const slowN = Object.values(sched).filter((s) => s.path === "consensus").length;

  function addTx() {
    const n = txs.length + 1;
    setTxs([...txs, { id: "tx" + n, touches: [], by: "alice" }]);
    setEditingTx("tx" + n);
  }

  function removeTx(id: string) {
    const next = txs.filter((t) => t.id !== id);
    setTxs(next);
    if (editingTx === id) setEditingTx(next[0]?.id ?? null);
  }

  function toggleTouch(txId: string, objId: string) {
    setTxs((cur) =>
      cur.map((t) =>
        t.id !== txId
          ? t
          : {
              ...t,
              touches: t.touches.includes(objId)
                ? t.touches.filter((x) => x !== objId)
                : [...t.touches, objId],
            },
      ),
    );
  }

  function setSender(txId: string, by: string) {
    setTxs((cur) => cur.map((t) => (t.id !== txId ? t : { ...t, by })));
  }

  const editing = txs.find((t) => t.id === editingTx) ?? null;

  const L =
    locale === "ko"
      ? {
          header: "객체 그래프 시뮬레이터 · 자유 입력",
          txs: "트랜잭션",
          add: "+ tx 추가",
          remove: "삭제",
          touches: "건드릴 객체",
          sender: "sender",
          fastPath: "빠른 경로",
          consensus: "합의 경로",
          step: "스텝",
          summary: "스케줄링 요약",
          fast: "병렬",
          serial: "직렬",
          totalSteps: "총 스텝",
          empty: "(객체를 골라 트랜잭션을 만드세요)",
        }
      : {
          header: "Object graph simulator, freeform",
          txs: "Transactions",
          add: "+ Add tx",
          remove: "Remove",
          touches: "Objects touched",
          sender: "sender",
          fastPath: "Fast path",
          consensus: "Consensus path",
          step: "step",
          summary: "Schedule summary",
          fast: "Parallel",
          serial: "Serialized",
          totalSteps: "Total steps",
          empty: "(pick objects to compose a tx)",
        };

  const SENDERS = ["alice", "bob", "carol"];

  return (
    <div className="not-prose my-8 rounded-2xl border border-line bg-surface-soft overflow-hidden">
      <div className="px-5 py-3 border-b border-line flex items-center justify-between flex-wrap gap-2">
        <div className="text-xs font-mono uppercase tracking-wider text-muted">
          {L.header}
        </div>
        <div className="text-[11px] font-mono text-muted">
          {L.fast} {fastN} · {L.serial} {slowN} · {L.totalSteps} {maxStep}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-5">
        {/* Tx editor */}
        <div className="md:col-span-2 p-4 border-b md:border-b-0 md:border-r border-line space-y-2">
          <div className="flex items-baseline justify-between mb-1">
            <div className="text-[11px] font-mono uppercase text-muted">
              {L.txs}
            </div>
            <button
              onClick={addTx}
              className="text-[11px] font-mono px-2 py-0.5 rounded border border-accent-border text-accent2 hover:bg-accent-bg"
            >
              {L.add}
            </button>
          </div>

          {txs.map((t, i) => {
            const slot = sched[t.id];
            const isFast = slot?.path === "fast";
            return (
              <button
                key={t.id}
                onClick={() => setEditingTx(t.id)}
                className={
                  "w-full text-left rounded-lg border p-2 transition-colors " +
                  (editingTx === t.id
                    ? "border-accent-border-strong bg-accent-bg"
                    : "border-line bg-bg hover:border-line2")
                }
              >
                <div className="flex items-center gap-2 mb-0.5">
                  <span
                    className="h-3 w-3 rounded flex-none"
                    style={{ background: COLORS[i % COLORS.length] }}
                  />
                  <span className="font-mono text-[12px] text-ink">{t.id}</span>
                  <span
                    className="text-[10px] font-mono px-1.5 py-0 rounded border"
                    style={{
                      color: isFast ? "var(--good)" : "var(--warm)",
                      borderColor: isFast ? "var(--good-border)" : "var(--warm-border)",
                      background: isFast ? "var(--good-bg)" : "var(--warm-bg)",
                    }}
                  >
                    {isFast ? L.fastPath : L.consensus}
                  </span>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      removeTx(t.id);
                    }}
                    className="ml-auto text-[11px] text-muted hover:text-bad"
                  >
                    ×
                  </button>
                </div>
                <div className="text-[10px] font-mono text-muted truncate">
                  {t.touches.length
                    ? `[${t.by}] ${t.touches.join(", ")}`
                    : L.empty}
                </div>
              </button>
            );
          })}

          {/* Editor for current tx */}
          {editing && (
            <div className="rounded-lg border border-line bg-bg p-3 mt-3">
              <div className="text-[11px] font-mono uppercase text-muted mb-2">
                {editing.id} · {L.touches}
              </div>
              <div className="flex flex-wrap gap-1 mb-3">
                {PALETTE.map((o) => {
                  const on = editing.touches.includes(o.id);
                  const tone =
                    o.kind === "owned"
                      ? "var(--accent)"
                      : o.kind === "shared"
                        ? "var(--warm)"
                        : "var(--purple)";
                  return (
                    <button
                      key={o.id}
                      onClick={() => toggleTouch(editing.id, o.id)}
                      className="text-[11px] font-mono px-2 py-0.5 rounded border transition-colors"
                      style={
                        on
                          ? {
                              borderColor: tone,
                              color: tone,
                              background: `color-mix(in srgb, ${tone} 12%, transparent)`,
                            }
                          : {
                              borderColor: "var(--line)",
                              color: "var(--muted)",
                            }
                      }
                    >
                      {o.label}
                    </button>
                  );
                })}
              </div>
              <div className="flex items-center gap-2 text-[11px]">
                <span className="font-mono text-muted">{L.sender}:</span>
                {SENDERS.map((s) => (
                  <button
                    key={s}
                    onClick={() => setSender(editing.id, s)}
                    className={cn(
                      "font-mono px-2 py-0.5 rounded border",
                      editing.by === s
                        ? "border-accent-border-strong text-accent2 bg-accent-bg"
                        : "border-line text-muted hover:text-ink",
                    )}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Schedule grid */}
        <div className="md:col-span-3 p-4 bg-bg">
          <div className="text-[11px] font-mono uppercase text-muted mb-2">
            {L.fastPath}
          </div>

          {[0, 1, 2, 3].map((lane) => (
            <div
              key={lane}
              className="grid items-center mb-1"
              style={{
                gridTemplateColumns: `90px repeat(${maxStep}, minmax(60px, 1fr))`,
              }}
            >
              <div className="text-[11px] font-mono text-muted">
                core {lane + 1}
              </div>
              {Array.from({ length: maxStep }).map((_, g) => {
                const e = Object.entries(sched).find(
                  ([, s]) => s.path === "fast" && s.lane === lane && s.step === g,
                );
                if (!e) {
                  return (
                    <div
                      key={g}
                      className="h-7 mx-0.5 rounded border border-line"
                      style={{ background: "var(--surface-soft)" }}
                    />
                  );
                }
                const [txId] = e;
                const idx = txs.findIndex((t) => t.id === txId);
                return (
                  <motion.div
                    layout
                    key={g}
                    className="h-7 mx-0.5 rounded text-[11px] font-mono text-white flex items-center justify-center"
                    style={{ background: COLORS[idx % COLORS.length] }}
                  >
                    {txId}
                  </motion.div>
                );
              })}
            </div>
          ))}

          <div className="mt-3 text-[11px] font-mono uppercase text-muted mb-2">
            {L.consensus}
          </div>
          <div
            className="grid items-stretch"
            style={{
              gridTemplateColumns: `90px repeat(${maxStep}, minmax(60px, 1fr))`,
            }}
          >
            <div className="text-[11px] font-mono text-muted self-center">
              consensus
            </div>
            {Array.from({ length: maxStep }).map((_, g) => {
              const here = Object.entries(sched).filter(
                ([, s]) => s.path === "consensus" && s.step === g,
              );
              if (here.length === 0) {
                return (
                  <div
                    key={g}
                    className="h-7 mx-0.5 rounded border border-line"
                    style={{ background: "var(--surface-soft)" }}
                  />
                );
              }
              return (
                <div key={g} className="h-7 mx-0.5 flex flex-col gap-0.5 rounded overflow-hidden">
                  {here.map(([txId]) => {
                    const idx = txs.findIndex((t) => t.id === txId);
                    return (
                      <motion.div
                        layout
                        key={txId}
                        className="flex-1 rounded text-[10px] font-mono text-white flex items-center justify-center"
                        style={{ background: COLORS[idx % COLORS.length] }}
                      >
                        {txId}
                      </motion.div>
                    );
                  })}
                </div>
              );
            })}
          </div>

          <div className="mt-4 pt-3 border-t border-line">
            <div className="text-[11px] font-mono uppercase text-muted mb-2">
              {L.summary}
            </div>
            <div className="grid grid-cols-3 gap-3 text-[12px]">
              <Stat label={L.fast} value={String(fastN)} tone="var(--good)" />
              <Stat label={L.serial} value={String(slowN)} tone="var(--warm)" />
              <Stat label={L.totalSteps} value={String(maxStep)} tone="var(--accent)" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function Stat({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone: string;
}) {
  return (
    <div className="rounded-lg border border-line bg-surface-soft p-2">
      <div className="text-[10px] font-mono uppercase text-muted mb-0.5">
        {label}
      </div>
      <div
        className="font-mono text-base tabular-nums"
        style={{ color: tone }}
      >
        {value}
      </div>
    </div>
  );
}
