"use client";

import { motion } from "framer-motion";
import type { Locale } from "@/i18n/locale";

export function HeroGraphic({ locale = "ko" }: { locale?: Locale }) {
  const sub = locale === "ko" ? "id, 버전, 소유자" : "id, version, owner";
  const tx = locale === "ko" ? "PTB, tx → 완결" : "PTB, tx → finality";
  return (
    <div className="relative w-full max-w-3xl mx-auto aspect-[2/1]">
      <svg viewBox="0 0 600 300" className="w-full h-full">
        <defs>
          <linearGradient id="hg-grad" x1="0" x2="1">
            <stop offset="0%" stopColor="#1e8af0" />
            <stop offset="100%" stopColor="#8250df" />
          </linearGradient>
          <radialGradient id="hg-glow">
            <stop offset="0%" stopColor="var(--accent)" stopOpacity={0.35} />
            <stop offset="100%" stopColor="var(--accent)" stopOpacity={0} />
          </radialGradient>
          <filter id="hg-blur">
            <feGaussianBlur stdDeviation="14" />
          </filter>
        </defs>

        <circle cx="300" cy="150" r="120" fill="url(#hg-glow)" filter="url(#hg-blur)" />

        <motion.g
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.8 }}
        >
          <rect x={250} y={120} width={100} height={60} rx={10} fill="var(--bg)" stroke="url(#hg-grad)" strokeWidth={2} />
          <text x={300} y={144} textAnchor="middle" fontSize={13} fill="var(--ink)" fontFamily="JetBrains Mono" fontWeight={600}>
            object
          </text>
          <text x={300} y={162} textAnchor="middle" fontSize={10} fill="var(--muted)" fontFamily="JetBrains Mono">
            {sub}
          </text>
        </motion.g>

        {Array.from({ length: 8 }).map((_, i) => {
          const angle = (i / 8) * Math.PI * 2;
          const cx = 300 + Math.cos(angle) * 130;
          const cy = 150 + Math.sin(angle) * 90;
          return (
            <motion.g
              key={i}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.1 * i, duration: 0.6 }}
            >
              <line
                x1={300}
                y1={150}
                x2={cx}
                y2={cy}
                stroke="var(--line)"
                strokeWidth={1}
                strokeDasharray="3 4"
              />
              <motion.circle
                cx={cx}
                cy={cy}
                r={9}
                fill="var(--bg)"
                stroke="var(--accent)"
                strokeWidth={1.5}
                animate={{
                  scale: [1, 1.15, 1],
                  opacity: [0.8, 1, 0.8],
                }}
                transition={{ duration: 2.4, delay: i * 0.2, repeat: Infinity }}
              />
              <text
                x={cx}
                y={cy + 3}
                textAnchor="middle"
                fontSize={9}
                fill="var(--accent)"
                fontFamily="JetBrains Mono"
              >
                v{i + 1}
              </text>
            </motion.g>
          );
        })}

        <motion.g
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
        >
          <rect x={232} y={250} width={136} height={28} rx={6} fill="var(--bg)" stroke="var(--line)" />
          <text x={300} y={268} textAnchor="middle" fontSize={11} fill="var(--accent)" fontFamily="JetBrains Mono">
            {tx}
          </text>
        </motion.g>
      </svg>
    </div>
  );
}
