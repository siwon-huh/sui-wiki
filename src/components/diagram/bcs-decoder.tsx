"use client";

import { useMemo, useState } from "react";
import type { Locale } from "@/i18n/locale";

/* A tiny BCS decoder for a handful of common Sui shapes. Not a complete BCS
   parser. The goal is teaching: paste bytes, see the type-level tree. */

type Node = {
  label: string;
  type: string;
  hex: string;          // raw bytes consumed
  value?: string;       // decoded value if leaf
  children?: Node[];
};

class Reader {
  view: DataView;
  off: number;
  bytes: Uint8Array;
  constructor(buf: Uint8Array) {
    this.bytes = buf;
    this.view = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
    this.off = 0;
  }
  remaining() {
    return this.bytes.length - this.off;
  }
  take(n: number): { hex: string; bytes: Uint8Array } {
    if (this.off + n > this.bytes.length) throw new Error("eof");
    const sub = this.bytes.slice(this.off, this.off + n);
    this.off += n;
    return { hex: toHex(sub), bytes: sub };
  }
  uleb128(): { value: number; hex: string } {
    let result = 0;
    let shift = 0;
    const start = this.off;
    while (true) {
      const b = this.bytes[this.off++];
      result |= (b & 0x7f) << shift;
      if ((b & 0x80) === 0) break;
      shift += 7;
      if (shift > 32) throw new Error("uleb128 too big");
    }
    return { value: result, hex: toHex(this.bytes.slice(start, this.off)) };
  }
  u8() {
    const v = this.view.getUint8(this.off);
    this.off += 1;
    return v;
  }
  u32le() {
    const v = this.view.getUint32(this.off, true);
    this.off += 4;
    return v;
  }
  u64le() {
    const lo = this.view.getUint32(this.off, true);
    const hi = this.view.getUint32(this.off + 4, true);
    this.off += 8;
    return BigInt(hi) * 0x1_0000_0000n + BigInt(lo);
  }
}

function toHex(b: Uint8Array): string {
  return Array.from(b)
    .map((x) => x.toString(16).padStart(2, "0"))
    .join(" ");
}

function parseHex(s: string): Uint8Array {
  const clean = s.replace(/0x/g, "").replace(/[^0-9a-fA-F]/g, "");
  if (clean.length % 2 !== 0) throw new Error("odd hex length");
  const out = new Uint8Array(clean.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  return out;
}

/* Decoders for a few example shapes */

type Shape = "address" | "coin" | "vector_u8" | "option_address" | "ptb_input";

function decode(shape: Shape, r: Reader): Node {
  switch (shape) {
    case "address": {
      const { hex } = r.take(32);
      return { label: "address", type: "fixed[32]", hex, value: "0x" + hex.replace(/ /g, "") };
    }
    case "coin": {
      const idStart = r.off;
      const { hex: idHex } = r.take(32);
      const balance = r.u64le();
      const balHex = toHex(r.bytes.slice(idStart + 32, r.off));
      return {
        label: "Coin<T>",
        type: "struct",
        hex: idHex + " " + balHex,
        children: [
          {
            label: "id",
            type: "UID (= fixed[32])",
            hex: idHex,
            value: "0x" + idHex.replace(/ /g, ""),
          },
          {
            label: "balance",
            type: "u64 little-endian",
            hex: balHex,
            value: balance.toString() + " MIST",
          },
        ],
      };
    }
    case "vector_u8": {
      const len = r.uleb128();
      const { hex: bytesHex, bytes } = r.take(len.value);
      const ascii =
        bytes.every((b) => b >= 0x20 && b < 0x7f)
          ? new TextDecoder().decode(bytes)
          : null;
      return {
        label: "vector<u8>",
        type: "ULEB128 length + bytes",
        hex: len.hex + " " + bytesHex,
        children: [
          { label: "length", type: "ULEB128", hex: len.hex, value: len.value.toString() },
          {
            label: "bytes",
            type: `byte[${len.value}]`,
            hex: bytesHex,
            value: ascii ? `"${ascii}"` : `(${len.value} bytes)`,
          },
        ],
      };
    }
    case "option_address": {
      const tag = r.u8();
      const tagHex = toHex(new Uint8Array([tag]));
      if (tag === 0) {
        return {
          label: "Option<address>",
          type: "enum",
          hex: tagHex,
          children: [{ label: "tag", type: "u8", hex: tagHex, value: "0 (None)" }],
        };
      }
      const addr = decode("address", r);
      return {
        label: "Option<address>",
        type: "enum",
        hex: tagHex + " " + addr.hex,
        children: [
          { label: "tag", type: "u8", hex: tagHex, value: "1 (Some)" },
          addr,
        ],
      };
    }
    case "ptb_input": {
      // Input enum (simplified): 0 = Pure(vector<u8>), 1 = Object(ObjectArg... approximation: ObjectID)
      const tag = r.u8();
      const tagHex = toHex(new Uint8Array([tag]));
      if (tag === 0) {
        const inner = decode("vector_u8", r);
        return {
          label: "CallArg::Pure",
          type: "PTB input",
          hex: tagHex + " " + inner.hex,
          children: [
            { label: "tag", type: "u8", hex: tagHex, value: "0 (Pure)" },
            inner,
          ],
        };
      }
      const inner = decode("address", r);
      return {
        label: "CallArg::Object",
        type: "PTB input",
        hex: tagHex + " " + inner.hex,
        children: [
          { label: "tag", type: "u8", hex: tagHex, value: "1 (Object)" },
          { ...inner, label: "object_id" },
        ],
      };
    }
  }
}

const PRESETS: { id: Shape; label: { ko: string; en: string }; hex: string }[] = [
  {
    id: "address",
    label: { ko: "주소", en: "Address (32 B)" },
    hex: "9c 7d 11 ab cd ef 01 23 45 67 89 ab cd ef 12 34 56 78 9a bc de f0 12 34 56 78 9a bc de f0 f3 a2",
  },
  {
    id: "coin",
    label: { ko: "Coin<SUI>", en: "Coin<SUI>" },
    hex:
      "c0 1c 0d e0 00 11 22 33 44 55 66 77 88 99 aa bb cc dd ee ff 00 11 22 33 44 55 66 77 88 99 aa bb" +
      " 40 42 0f 00 00 00 00 00",
  },
  {
    id: "vector_u8",
    label: { ko: "vector<u8> = 'BREW'", en: "vector<u8> = 'BREW'" },
    hex: "04 42 52 45 57",
  },
  {
    id: "option_address",
    label: { ko: "Option<address> Some", en: "Option<address> Some" },
    hex:
      "01" +
      " a1 1c e0 00 ff ff aa aa bb bb cc cc dd dd ee ee 00 11 22 33 44 55 66 77 88 99 aa bb cc dd ef 00",
  },
  {
    id: "ptb_input",
    label: { ko: "PTB Input::Pure(\"hi\")", en: "PTB Input::Pure(\"hi\")" },
    hex: "00 02 68 69",
  },
];

export function BcsDecoder({ locale = "ko" }: { locale?: Locale }) {
  const [shape, setShape] = useState<Shape>("coin");
  const [hex, setHex] = useState(PRESETS[1].hex);

  const result = useMemo(() => {
    try {
      const r = new Reader(parseHex(hex));
      const tree = decode(shape, r);
      const leftover = r.remaining();
      return { ok: true as const, tree, leftover };
    } catch (e) {
      return { ok: false as const, error: (e as Error).message };
    }
  }, [shape, hex]);

  const L =
    locale === "ko"
      ? {
          header: "BCS 디코더 · 16진수를 트리로",
          shape: "디코딩 형식",
          input: "입력 (16진수)",
          presetLabel: "예시",
          tree: "디코딩 트리",
          consumed: "소비",
          leftover: "잔여 바이트",
          error: "파싱 오류",
        }
      : {
          header: "BCS decoder, hex → tree",
          shape: "Decode as",
          input: "Input (hex)",
          presetLabel: "Examples",
          tree: "Decoded tree",
          consumed: "consumed",
          leftover: "leftover bytes",
          error: "parse error",
        };

  return (
    <div className="not-prose my-8 rounded-2xl border border-line bg-surface-soft overflow-hidden">
      <div className="px-5 py-3 border-b border-line flex items-center justify-between flex-wrap gap-2">
        <div className="text-xs font-mono uppercase tracking-wider text-muted">
          {L.header}
        </div>
        <div className="flex flex-wrap gap-1">
          {PRESETS.map((p) => (
            <button
              key={p.id}
              onClick={() => {
                setShape(p.id);
                setHex(p.hex);
              }}
              className="text-[11px] font-mono px-2 py-0.5 rounded border border-line text-muted hover:text-ink hover:border-accent-border"
            >
              {p.label[locale]}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-5">
        <div className="md:col-span-2 p-5 border-b md:border-b-0 md:border-r border-line space-y-4">
          <div>
            <label className="block text-[11px] font-mono uppercase text-muted mb-1">
              {L.shape}
            </label>
            <select
              value={shape}
              onChange={(e) => setShape(e.target.value as Shape)}
              className="w-full text-[13px] font-mono bg-bg border border-line rounded px-2 py-1.5 text-ink"
            >
              {PRESETS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label[locale]}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-mono uppercase text-muted mb-1">
              {L.input}
            </label>
            <textarea
              value={hex}
              onChange={(e) => setHex(e.target.value)}
              className="w-full text-[12px] font-mono bg-bg border border-line rounded p-2 text-ink resize-none"
              rows={8}
              spellCheck={false}
            />
          </div>
        </div>

        <div className="md:col-span-3 p-5 bg-bg">
          <div className="text-[11px] font-mono uppercase text-muted mb-2">
            {L.tree}
          </div>
          {result.ok ? (
            <div>
              <NodeView node={result.tree} depth={0} />
              {result.leftover > 0 && (
                <div className="mt-3 text-[11px] font-mono text-warn">
                  {L.leftover}: {result.leftover}
                </div>
              )}
            </div>
          ) : (
            <div className="text-[12px] font-mono text-bad">
              {L.error}: {result.error}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function NodeView({ node, depth }: { node: Node; depth: number }) {
  return (
    <div className="font-mono text-[12px] leading-relaxed">
      <div className="flex items-baseline gap-2 flex-wrap">
        <span style={{ color: "var(--accent)" }}>
          {"  ".repeat(depth)}
          {node.label}
        </span>
        <span className="text-muted">: {node.type}</span>
        {node.value && (
          <span className="text-ink">= {node.value}</span>
        )}
      </div>
      <div
        className="ml-4 text-[11px] mt-0.5 mb-1"
        style={{ color: "var(--warm)" }}
      >
        {"  ".repeat(depth)}
        {node.hex}
      </div>
      {node.children?.map((c, i) => (
        <NodeView key={i} node={c} depth={depth + 1} />
      ))}
    </div>
  );
}
