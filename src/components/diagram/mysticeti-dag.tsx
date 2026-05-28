"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import type { Locale } from "@/i18n/locale";

const VALIDATORS = ["A", "B", "C", "D"];
const ROUNDS = 5;

type Block = { v: string; r: number; isLeader: boolean; committed: boolean };

function makeDag(round: number): Block[] {
  const blocks: Block[] = [];
  for (let r = 0; r < ROUNDS; r++) {
    for (let v = 0; v < VALIDATORS.length; v++) {
      const isLeader = r % VALIDATORS.length === v;
      blocks.push({
        v: VALIDATORS[v],
        r,
        isLeader,
        committed: r <= round - 2,
      });
    }
  }
  return blocks;
}

export function MysticetiDag({ locale = "ko" }: { locale?: Locale }) {
  const [round, setRound] = useState(0);
  const [playing, setPlaying] = useState(false);
  const blocks = makeDag(round);

  useEffect(() => {
    if (!playing) return;
    const t = setTimeout(() => {
      setRound((r) => {
        if (r + 1 >= ROUNDS) {
          setPlaying(false);
          return ROUNDS - 1;
        }
        return r + 1;
      });
    }, 900);
    return () => clearTimeout(t);
  }, [playing, round]);

  const w = 560;
  const h = 280;
  const colW = w / (ROUNDS + 1);
  const rowH = (h - 40) / VALIDATORS.length;
  const xy = (r: number, v: number) => ({ x: 40 + r * colW, y: 30 + v * rowH + rowH / 2 });

  const L = locale === "ko"
    ? { header: "Mysticeti DAG, 인터랙티브", play: "▶ 라운드 재생", playing: "재생 중…", reset: "초기화", round: "라운드", legend: ["리더 슬롯", "제안 블록", "커밋 (간접)"] }
    : { header: "Mysticeti DAG, interactive",  play: "▶ Play rounds", playing: "Playing…", reset: "Reset",   round: "round",   legend: ["leader slot", "proposed block", "committed (indirect)"] };

  return (
    <div className="not-prose my-8 rounded-2xl border border-line bg-surface-soft overflow-hidden">
      <div className="px-5 py-3 border-b border-line flex items-center justify-between">
        <div className="text-xs font-mono uppercase tracking-wider text-muted">{L.header}</div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => { setRound(0); setPlaying(true); }}
            className="px-3 py-1 text-xs rounded-md border border-accent-border bg-accent-bg text-accent2 hover:bg-accent-bg-strong"
          >
            {playing ? L.playing : L.play}
          </button>
          <button
            onClick={() => { setRound(0); setPlaying(false); }}
            className="px-3 py-1 text-xs rounded-md border border-line text-muted hover:text-ink"
          >
            {L.reset}
          </button>
        </div>
      </div>

      <div className="px-5 py-6 overflow-x-auto">
        <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-auto min-w-[520px]">
          {VALIDATORS.map((v, i) => (
            <text key={v} x={18} y={30 + i * rowH + rowH / 2 + 4} fontSize={11} fontFamily="JetBrains Mono" fill="var(--muted)">
              v{i + 1}
            </text>
          ))}

          {Array.from({ length: ROUNDS }).map((_, r) => (
            <text key={r} x={40 + r * colW} y={16} fontSize={10} fontFamily="JetBrains Mono"
                  fill={r <= round ? "var(--accent)" : "var(--muted)"} textAnchor="middle">
              {L.round} {r + 1}
            </text>
          ))}

          {blocks.map((b) => {
            if (b.r === 0 || b.r > round) return null;
            const me = xy(b.r, VALIDATORS.indexOf(b.v));
            return VALIDATORS.slice(0, 3).map((pv, pi) => {
              const parent = xy(b.r - 1, VALIDATORS.indexOf(pv));
              return (
                <motion.line
                  key={`${b.v}-${b.r}-${pv}`}
                  x1={parent.x}
                  y1={parent.y}
                  x2={me.x}
                  y2={me.y}
                  stroke={b.committed ? "#1a7f37" : "var(--line)"}
                  strokeWidth={1}
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 0.4, delay: pi * 0.08 }}
                />
              );
            });
          })}

          {blocks.map((b) => {
            const i = VALIDATORS.indexOf(b.v);
            const p = xy(b.r, i);
            const visible = b.r <= round;
            return (
              <motion.g
                key={`${b.v}-${b.r}`}
                initial={{ opacity: 0, scale: 0.7 }}
                animate={{ opacity: visible ? 1 : 0.18, scale: 1 }}
                transition={{ duration: 0.3, delay: 0.05 * i }}
              >
                <circle
                  cx={p.x}
                  cy={p.y}
                  r={b.isLeader ? 11 : 8}
                  fill={b.committed ? "#1a7f37" : b.isLeader ? "#bf5915" : "var(--surface)"}
                  stroke={b.isLeader ? "#bf5915" : "var(--accent)"}
                  strokeWidth={b.isLeader ? 2 : 1.5}
                />
                {b.isLeader && (
                  <text x={p.x} y={p.y + 3} fontSize={9} fill="#ffffff" textAnchor="middle" fontWeight={700}>
                    L
                  </text>
                )}
              </motion.g>
            );
          })}
        </svg>
      </div>

      <div className="px-5 pb-5 grid grid-cols-3 gap-2 text-[11px]">
        <Legend dot="#bf5915" label={L.legend[0]} />
        <Legend dot="#1e8af0" label={L.legend[1]} />
        <Legend dot="#1a7f37" label={L.legend[2]} />
      </div>
    </div>
  );
}

function Legend({ dot, label }: { dot: string; label: string }) {
  return (
    <div className="flex items-center gap-2">
      <span className="h-2 w-2 rounded-full" style={{ background: dot }} />
      <span className="text-muted">{label}</span>
    </div>
  );
}
