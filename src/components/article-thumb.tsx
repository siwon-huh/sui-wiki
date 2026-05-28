import type { Topic } from "@/lib/topics";

type ThumbProps = { kind: Topic["thumb"] };

/**
 * Tiny decorative thumbnail for each article card.
 * Inspired by ETHVIZ's article list: small SVG that hints at the topic.
 */
export function ArticleThumb({ kind }: ThumbProps) {
  return (
    <div className="h-full w-full flex items-center justify-center">
      <svg viewBox="0 0 80 80" className="h-16 w-16 sm:h-20 sm:w-20">
        {render(kind)}
      </svg>
    </div>
  );
}

function render(kind: Topic["thumb"]) {
  switch (kind) {
    case "tx":
      return (
        <g fill="none" stroke="var(--muted)" strokeWidth="2">
          <circle cx="14" cy="40" r="6" />
          <circle cx="40" cy="40" r="6" fill="var(--accent)" stroke="var(--accent)" />
          <circle cx="66" cy="40" r="6" />
          <line x1="20" y1="40" x2="34" y2="40" />
          <line x1="46" y1="40" x2="60" y2="40" />
        </g>
      );
    case "wallet":
      return (
        <g>
          {[0, 1, 2].map((row) =>
            [0, 1, 2].map((col) => (
              <rect
                key={`${row}-${col}`}
                x={20 + col * 14}
                y={20 + row * 14}
                width="10"
                height="10"
                rx="2"
                fill={row === 1 && col === 1 ? "var(--accent)" : "var(--surface2)"}
                stroke="var(--line)"
              />
            )),
          )}
          <circle cx="56" cy="56" r="8" fill="var(--bg)" stroke="var(--accent)" strokeWidth="2" />
          <text x="56" y="60" textAnchor="middle" fontSize="9" fill="var(--accent)" fontFamily="JetBrains Mono">
            zk
          </text>
        </g>
      );
    case "gas":
      return (
        <g>
          <path
            d="M22 60 V32 a6 6 0 0 1 6 -6 h16 a6 6 0 0 1 6 6 v28"
            fill="none"
            stroke="var(--muted)"
            strokeWidth="2"
          />
          <line x1="22" y1="60" x2="50" y2="60" stroke="var(--muted)" strokeWidth="2" />
          <path d="M50 38 h6 a4 4 0 0 1 4 4 v8 a4 4 0 0 1 -4 4 h-2" fill="none" stroke="var(--muted)" strokeWidth="2" />
          <path d="M30 46 l6 -8 -2 6 h6 l-6 8 2 -6 z" fill="var(--warm)" />
        </g>
      );
    case "publish":
      return (
        <g fill="none" stroke="var(--good)" strokeWidth="2">
          <rect x="16" y="22" width="22" height="36" rx="3" />
          <line x1="20" y1="30" x2="34" y2="30" />
          <line x1="20" y1="38" x2="34" y2="38" />
          <line x1="20" y1="46" x2="30" y2="46" />
          <path d="M40 40 h12 l-4 -4 m4 4 l-4 4" />
          <rect x="54" y="28" width="14" height="24" rx="3" fill="var(--good-bg)" />
        </g>
      );
    case "move":
      return (
        <g fontFamily="JetBrains Mono" fontSize="10" fill="var(--purple)">
          <rect x="14" y="14" width="52" height="52" rx="6" fill="var(--surface2)" stroke="var(--line)" />
          <text x="22" y="32">{"{"}</text>
          <text x="30" y="44">struct</text>
          <text x="22" y="56">{"}"}</text>
        </g>
      );
    case "object":
      return (
        <g fill="none" stroke="var(--warm)" strokeWidth="2">
          <rect x="16" y="22" width="22" height="36" rx="4" />
          <rect x="44" y="14" width="22" height="22" rx="4" />
          <rect x="44" y="44" width="22" height="22" rx="4" />
          <path d="M38 40 h6" />
        </g>
      );
    case "ptb":
      return (
        <g>
          {[0, 1, 2, 3].map((i) => (
            <g key={i}>
              <rect x="14" y={12 + i * 14} width="52" height="10" rx="2" fill="var(--surface2)" stroke="var(--line)" />
              <circle cx="20" cy={17 + i * 14} r="2" fill={["var(--accent)", "var(--warm)", "var(--purple)", "var(--good)"][i]} />
            </g>
          ))}
        </g>
      );
    case "mysticeti":
      return (
        <g fill="none" stroke="var(--good)" strokeWidth="1.5">
          {[0, 1, 2].map((c) =>
            [0, 1, 2].map((r) => (
              <circle key={`${c}-${r}`} cx={20 + c * 20} cy={20 + r * 20} r="4" />
            )),
          )}
          <path d="M20 20 L40 40 L60 20 M20 40 L40 60 L60 40" stroke="var(--accent)" />
        </g>
      );
    case "zklogin":
      return (
        <g>
          <circle cx="40" cy="40" r="22" fill="var(--accent-bg)" stroke="var(--accent)" strokeWidth="2" />
          <text x="40" y="44" textAnchor="middle" fontSize="14" fontFamily="JetBrains Mono" fill="var(--accent)">
            zk
          </text>
          <path d="M20 60 L40 56 L60 60" fill="none" stroke="var(--muted)" strokeWidth="1.5" />
        </g>
      );
    case "walrus":
      return (
        <g>
          {[0, 1, 2, 3, 4].map((i) => {
            const angle = (i / 5) * Math.PI * 2 - Math.PI / 2;
            const cx = 40 + Math.cos(angle) * 20;
            const cy = 40 + Math.sin(angle) * 20;
            return (
              <rect
                key={i}
                x={cx - 4}
                y={cy - 4}
                width="8"
                height="8"
                rx="1"
                fill="var(--good)"
                opacity={0.4 + i * 0.12}
              />
            );
          })}
          <circle cx="40" cy="40" r="6" fill="var(--bg)" stroke="var(--good)" strokeWidth="2" />
        </g>
      );
    case "predict":
      return (
        <g>
          <rect x="14" y="34" width="22" height="22" rx="3" fill="var(--good-bg)" stroke="var(--good)" strokeWidth="1.5" />
          <rect x="44" y="34" width="22" height="22" rx="3" fill="var(--bad-bg)" stroke="var(--bad)" strokeWidth="1.5" />
          <text x="25" y="50" textAnchor="middle" fontSize="10" fontFamily="JetBrains Mono" fill="var(--good)">
            YES
          </text>
          <text x="55" y="50" textAnchor="middle" fontSize="10" fontFamily="JetBrains Mono" fill="var(--bad)">
            NO
          </text>
          <line x1="14" y1="62" x2="55" y2="62" stroke="var(--purple)" strokeWidth="3" strokeLinecap="round" />
        </g>
      );
    case "deepbook":
      return (
        <g>
          {Array.from({ length: 6 }).map((_, i) => (
            <rect
              key={i}
              x={14}
              y={18 + i * 5}
              width={16 + (5 - i) * 3}
              height="3"
              fill="var(--good)"
              opacity={0.5 + i * 0.08}
            />
          ))}
          {Array.from({ length: 6 }).map((_, i) => (
            <rect
              key={i + "b"}
              x={50}
              y={18 + i * 5}
              width={16 + i * 3}
              height="3"
              fill="var(--bad)"
              opacity={0.85 - i * 0.08}
            />
          ))}
          <line x1="40" y1="14" x2="40" y2="68" stroke="var(--line)" strokeDasharray="2 3" />
        </g>
      );
    case "stable":
      return (
        <g>
          <circle cx="40" cy="40" r="22" fill="var(--accent-bg)" stroke="var(--accent)" strokeWidth="2" />
          <text x="40" y="46" textAnchor="middle" fontSize="20" fontFamily="JetBrains Mono" fontWeight="bold" fill="var(--accent)">
            $
          </text>
          <circle cx="58" cy="22" r="6" fill="var(--bg)" stroke="var(--good)" strokeWidth="1.5" />
          <circle cx="22" cy="22" r="6" fill="var(--bg)" stroke="var(--good)" strokeWidth="1.5" />
        </g>
      );
    case "bridge":
      return (
        <g>
          <rect x="10" y="36" width="20" height="14" rx="3" fill="var(--accent)" />
          <text x="20" y="46" textAnchor="middle" fontSize="9" fontFamily="JetBrains Mono" fill="#fff">
            ETH
          </text>
          <rect x="50" y="36" width="20" height="14" rx="3" fill="var(--good)" />
          <text x="60" y="46" textAnchor="middle" fontSize="9" fontFamily="JetBrains Mono" fill="#fff">
            SUI
          </text>
          <line x1="30" y1="43" x2="50" y2="43" stroke="var(--bad)" strokeWidth="2" />
          <text x="40" y="40" textAnchor="middle" fontSize="14" fontWeight="bold" fill="var(--bad)">
            ×
          </text>
        </g>
      );
    case "aa":
      return (
        <g fill="none" stroke="var(--bad)" strokeWidth="2">
          <path d="M40 14 L60 26 V46 C60 56 50 64 40 66 C30 64 20 56 20 46 V26 Z" />
          <text x="40" y="46" textAnchor="middle" fontSize="12" fontFamily="JetBrains Mono" fontWeight="bold" fill="var(--bad)" stroke="none">
            AA
          </text>
        </g>
      );
    case "bcs":
      return (
        <g fontFamily="JetBrains Mono" fontSize="9" fill="var(--good)">
          <rect x="14" y="20" width="52" height="40" rx="3" fill="var(--surface2)" stroke="var(--line)" />
          <text x="20" y="32">7b 50 54</text>
          <text x="20" y="44">42 03 a1</text>
          <text x="20" y="56">1c e0 00</text>
          <line x1="50" y1="40" x2="68" y2="40" stroke="var(--good)" strokeWidth="1.5" />
          <polygon points="62,36 70,40 62,44" fill="var(--good)" />
        </g>
      );
    case "verifier":
      return (
        <g>
          <rect x="14" y="20" width="52" height="40" rx="3" fill="var(--surface2)" stroke="var(--line)" />
          {/* check + x marks */}
          <text x="22" y="34" fontFamily="JetBrains Mono" fontSize="10" fill="var(--good)">✓</text>
          <text x="34" y="34" fontFamily="JetBrains Mono" fontSize="9" fill="var(--muted)">copy</text>
          <text x="22" y="48" fontFamily="JetBrains Mono" fontSize="10" fill="var(--bad)">✗</text>
          <text x="34" y="48" fontFamily="JetBrains Mono" fontSize="9" fill="var(--muted)">drop</text>
        </g>
      );
    case "econ":
      return (
        <g>
          <path
            d="M14 60 Q30 50 40 40 T66 22"
            fill="none"
            stroke="var(--accent)"
            strokeWidth="2"
          />
          <line x1="14" y1="14" x2="14" y2="62" stroke="var(--muted)" strokeWidth="1" />
          <line x1="14" y1="62" x2="66" y2="62" stroke="var(--muted)" strokeWidth="1" />
          <circle cx="40" cy="40" r="3" fill="var(--accent)" />
          <text x="40" y="34" textAnchor="middle" fontSize="9" fontFamily="JetBrains Mono" fill="var(--accent)">
            SUI
          </text>
        </g>
      );
    case "scheduler":
      return (
        <g>
          {[
            { x: 14, y: 20, w: 24 },
            { x: 14, y: 35, w: 24 },
            { x: 14, y: 50, w: 36 },
            { x: 42, y: 20, w: 24 },
            { x: 42, y: 35, w: 18 },
          ].map((b, i) => (
            <rect
              key={i}
              x={b.x}
              y={b.y}
              width={b.w}
              height="10"
              rx="2"
              fill={["var(--accent)", "var(--warm)", "var(--good)", "var(--purple)", "var(--bad)"][i]}
              opacity={0.85}
            />
          ))}
          <line x1="36" y1="14" x2="36" y2="66" stroke="var(--line)" strokeDasharray="2 3" />
        </g>
      );
    case "mev":
      return (
        <g>
          <rect x="14" y="32" width="14" height="14" rx="2" fill="var(--bad)" />
          <rect x="32" y="32" width="14" height="14" rx="2" fill="var(--good)" />
          <rect x="50" y="32" width="14" height="14" rx="2" fill="var(--bad)" />
          <text x="21" y="42" fontSize="9" fontFamily="JetBrains Mono" textAnchor="middle" fill="#fff">A</text>
          <text x="39" y="42" fontSize="9" fontFamily="JetBrains Mono" textAnchor="middle" fill="#fff">V</text>
          <text x="57" y="42" fontSize="9" fontFamily="JetBrains Mono" textAnchor="middle" fill="#fff">B</text>
          <text x="40" y="62" fontSize="9" textAnchor="middle" fill="var(--muted)" fontFamily="JetBrains Mono">
            sandwich
          </text>
        </g>
      );
  }
}
