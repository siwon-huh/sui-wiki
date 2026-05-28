import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx,mdx}"],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        bg: "var(--bg)",
        "bg-overlay": "var(--bg-overlay)",
        "bg-glass": "var(--bg-glass)",

        surface: "var(--surface)",
        "surface-soft": "var(--surface-soft)",
        "surface-strong": "var(--surface-strong)",
        surface2: "var(--surface2)",

        line: "var(--line)",
        "line-soft": "var(--line-soft)",
        "line-soft2": "var(--line-soft2)",
        line2: "var(--line2)",

        ink: "var(--ink)",
        inkSoft: "var(--inkSoft)",
        muted: "var(--muted)",

        accent: "var(--accent)",
        accent2: "var(--accent2)",
        "accent-soft": "var(--accentSoft)",
        "accent-bg": "var(--accent-bg)",
        "accent-bg-strong": "var(--accent-bg-strong)",
        "accent-border": "var(--accent-border)",
        "accent-border-strong": "var(--accent-border-strong)",

        warm: "var(--warm)",
        "warm-bg": "var(--warm-bg)",
        "warm-border": "var(--warm-border)",

        good: "var(--good)",
        "good-bg": "var(--good-bg)",
        "good-border": "var(--good-border)",

        warn: "var(--warn)",
        "warn-bg": "var(--warn-bg)",
        "warn-border": "var(--warn-border)",

        bad: "var(--bad)",
        "bad-bg": "var(--bad-bg)",
        "bad-border": "var(--bad-border)",

        purple: "var(--purple)",
        "purple-bg": "var(--purple-bg)",
        "purple-border": "var(--purple-border)",
      },
      fontFamily: {
        sans: ["var(--font-sans)", "ui-sans-serif", "system-ui"],
        mono: ["var(--font-mono)", "ui-monospace", "SFMono-Regular"],
        display: ["var(--font-display)", "ui-sans-serif", "system-ui"],
      },
      animation: {
        float: "float 6s ease-in-out infinite",
      },
      keyframes: {
        float: {
          "0%,100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-6px)" },
        },
      },
    },
  },
  plugins: [],
};
export default config;
