"use client";

import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import type { Locale } from "@/i18n/locale";

/* Visualize how results flow between PTB commands.
   - Predefined PTB with several commands
   - Each command produces results (named) and consumes earlier ones
   - User can hover/select a command and see which results feed in and out
   - Hot-potato results are highlighted distinctly (must be consumed) */

type ResultKind = "coin" | "object" | "vec" | "hot_potato";

type Cmd = {
  id: string;
  op: string;
  produces: { name: string; kind: ResultKind; label: string }[];
  consumes: string[]; // names of prior results
};

const FLOW: Cmd[] = [
  {
    id: "c0",
    op: "SplitCoins(gas, [10_000_000])",
    produces: [{ name: "r0", kind: "coin", label: "Coin<SUI>" }],
    consumes: [],
  },
  {
    id: "c1",
    op: "MoveCall: lend::pool::borrow",
    produces: [
      { name: "r1a", kind: "coin", label: "Coin<USDC>" },
      { name: "r1b", kind: "hot_potato", label: "Loan (hot)" },
    ],
    consumes: ["r0"],
  },
  {
    id: "c2",
    op: "MoveCall: dexA::pool::swap",
    produces: [{ name: "r2", kind: "coin", label: "Coin<SUI>" }],
    consumes: ["r1a"],
  },
  {
    id: "c3",
    op: "MoveCall: dexB::pool::swap",
    produces: [{ name: "r3", kind: "coin", label: "Coin<USDC>" }],
    consumes: ["r2"],
  },
  {
    id: "c4",
    op: "MoveCall: lend::pool::repay",
    produces: [],
    consumes: ["r3", "r1b"],
  },
];

const KIND_COLOR: Record<ResultKind, string> = {
  coin: "var(--accent)",
  object: "var(--good)",
  vec: "var(--warm)",
  hot_potato: "var(--bad)",
};

export function PtbResultFlow({ locale = "ko" }: { locale?: Locale }) {
  const [selected, setSelected] = useState<string>("c1");

  // Build connections
  const edges = useMemo(() => {
    const es: { from: string; to: string; name: string; kind: ResultKind }[] = [];
    for (const cmd of FLOW) {
      for (const cname of cmd.consumes) {
        // find which earlier command produced cname
        const from = FLOW.find((p) => p.produces.some((r) => r.name === cname));
        if (!from) continue;
        const result = from.produces.find((r) => r.name === cname)!;
        es.push({ from: from.id, to: cmd.id, name: cname, kind: result.kind });
      }
    }
    return es;
  }, []);

  const allHotPotatoes = FLOW.flatMap((c) =>
    c.produces.filter((r) => r.kind === "hot_potato").map((r) => r.name),
  );
  const consumed = new Set(FLOW.flatMap((c) => c.consumes));
  const danglingHot = allHotPotatoes.filter((n) => !consumed.has(n));

  const cmd = FLOW.find((c) => c.id === selected)!;
  const incoming = edges.filter((e) => e.to === selected);
  const outgoing = edges.filter((e) => e.from === selected);

  const L =
    locale === "ko"
      ? {
          header: "PTB 결과 흐름 · 명령 클릭",
          incoming: "들어오는 결과",
          outgoing: "내보내는 결과",
          legend: "범례",
          hot: "핫포테이토 (반드시 소비)",
          coin: "Coin",
          object: "객체",
          all_consumed: "모든 핫포테이토가 소비됨",
          dangling: (n: string) => `${n}이 소비되지 않음 → 컴파일 실패`,
          status: "타입 검사",
          empty: "없음",
        }
      : {
          header: "PTB result flow · click a command",
          incoming: "Incoming",
          outgoing: "Outgoing",
          legend: "Legend",
          hot: "Hot potato (must consume)",
          coin: "Coin",
          object: "Object",
          all_consumed: "All hot potatoes are consumed",
          dangling: (n: string) => `${n} unconsumed → fails type check`,
          status: "Type check",
          empty: "none",
        };

  return (
    <div className="not-prose my-8 rounded-2xl border border-line bg-surface-soft overflow-hidden">
      <div className="px-5 py-3 border-b border-line">
        <div className="text-xs font-mono uppercase tracking-wider text-muted">
          {L.header}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-5">
        {/* Commands list + edges as SVG */}
        <div className="md:col-span-3 p-5 border-b md:border-b-0 md:border-r border-line">
          <div className="relative">
            <svg
              viewBox="0 0 480 280"
              className="absolute inset-0 w-full h-full pointer-events-none"
            >
              {edges.map((e, i) => {
                const fromIdx = FLOW.findIndex((c) => c.id === e.from);
                const toIdx = FLOW.findIndex((c) => c.id === e.to);
                const fromY = 35 + fromIdx * 50 + 22;
                const toY = 35 + toIdx * 50 + 22;
                const active = e.from === selected || e.to === selected;
                const fromX = 360;
                const toX = 360;
                const midX = 400 + (i % 3) * 18;
                return (
                  <motion.path
                    key={`${e.from}-${e.to}-${e.name}`}
                    d={`M ${fromX} ${fromY} C ${midX} ${fromY}, ${midX} ${toY}, ${toX} ${toY}`}
                    stroke={KIND_COLOR[e.kind]}
                    strokeWidth={active ? 2.5 : 1}
                    fill="none"
                    opacity={active ? 1 : 0.35}
                  />
                );
              })}
            </svg>

            <div className="relative space-y-2">
              {FLOW.map((c, i) => {
                const isSelected = c.id === selected;
                return (
                  <button
                    key={c.id}
                    onClick={() => setSelected(c.id)}
                    className="w-full text-left"
                  >
                    <motion.div
                      animate={{ scale: isSelected ? 1.02 : 1 }}
                      className={
                        "rounded-lg border p-3 transition-colors " +
                        (isSelected
                          ? "border-accent-border-strong bg-accent-bg"
                          : "border-line bg-bg hover:border-line2")
                      }
                    >
                      <div className="flex items-baseline gap-2 mb-1">
                        <span className="text-[10px] font-mono text-muted">[{i}]</span>
                        <span className="font-mono text-[12px] text-ink truncate">
                          {c.op}
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-1.5 text-[10px] font-mono">
                        {c.consumes.length > 0 && (
                          <span className="text-muted">in: {c.consumes.join(", ")}</span>
                        )}
                        {c.produces.length > 0 && (
                          <span className="text-muted">
                            / out:{" "}
                            {c.produces.map((r) => (
                              <span key={r.name} style={{ color: KIND_COLOR[r.kind] }}>
                                {r.name}
                                {r.kind === "hot_potato" ? "🔥" : ""}{" "}
                              </span>
                            ))}
                          </span>
                        )}
                      </div>
                    </motion.div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Detail panel */}
        <div className="md:col-span-2 p-5 bg-bg">
          <div className="text-[11px] font-mono uppercase text-muted mb-1">
            {cmd.id} · {cmd.op.split("(")[0]}
          </div>

          <div className="mt-3">
            <div className="text-[11px] font-mono uppercase text-muted mb-1">
              {L.incoming}
            </div>
            {incoming.length === 0 ? (
              <div className="text-[12px] text-muted font-mono">{L.empty}</div>
            ) : (
              incoming.map((e) => (
                <Pill key={e.name} name={e.name} kind={e.kind} from={e.from} />
              ))
            )}
          </div>

          <div className="mt-3">
            <div className="text-[11px] font-mono uppercase text-muted mb-1">
              {L.outgoing}
            </div>
            {outgoing.length === 0 ? (
              <div className="text-[12px] text-muted font-mono">{L.empty}</div>
            ) : (
              outgoing.map((e) => (
                <Pill key={e.name} name={e.name} kind={e.kind} to={e.to} />
              ))
            )}
          </div>

          <div className="mt-4 pt-3 border-t border-line">
            <div className="text-[11px] font-mono uppercase text-muted mb-1">
              {L.status}
            </div>
            <motion.div
              key={danglingHot.length}
              initial={{ scale: 0.95 }}
              animate={{ scale: 1 }}
              className="text-[13px] font-medium"
              style={{
                color: danglingHot.length === 0 ? "var(--good)" : "var(--bad)",
              }}
            >
              {danglingHot.length === 0
                ? "✓ " + L.all_consumed
                : "✗ " + L.dangling(danglingHot.join(", "))}
            </motion.div>
          </div>

          <div className="mt-4 pt-3 border-t border-line">
            <div className="text-[11px] font-mono uppercase text-muted mb-2">
              {L.legend}
            </div>
            <div className="space-y-1 text-[11px] font-mono">
              <LegendItem color={KIND_COLOR.coin} label={L.coin} />
              <LegendItem color={KIND_COLOR.object} label={L.object} />
              <LegendItem color={KIND_COLOR.hot_potato} label={L.hot} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function Pill({
  name,
  kind,
  from,
  to,
}: {
  name: string;
  kind: ResultKind;
  from?: string;
  to?: string;
}) {
  return (
    <div className="flex items-center gap-1.5 text-[11px] font-mono mb-0.5">
      <span
        className="h-2 w-2 rounded-full"
        style={{ background: KIND_COLOR[kind] }}
      />
      <span style={{ color: KIND_COLOR[kind] }}>
        {name}
        {kind === "hot_potato" ? " 🔥" : ""}
      </span>
      <span className="text-muted">
        {from && <>from {from}</>}
        {to && <>→ to {to}</>}
      </span>
    </div>
  );
}

function LegendItem({ color, label }: { color: string; label: string }) {
  return (
    <div className="flex items-center gap-2">
      <span className="h-2 w-2 rounded-full" style={{ background: color }} />
      <span className="text-muted">{label}</span>
    </div>
  );
}
