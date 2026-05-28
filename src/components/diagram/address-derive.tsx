"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import type { Locale } from "@/i18n/locale";

const SCHEMES = [
  { id: "ed25519",   label: "Ed25519",    flag: "0x00", color: "#1e8af0" },
  { id: "secp256k1", label: "Secp256k1",  flag: "0x01", color: "#bf5915" },
  { id: "secp256r1", label: "Secp256r1",  flag: "0x02", color: "#8250df" },
  { id: "multisig",  label: "Multisig",   flag: "0x03", color: "#1a7f37" },
  { id: "zklogin",   label: "zkLogin",    flag: "0x05", color: "#9a6700" },
  { id: "passkey",   label: "Passkey",    flag: "0x06", color: "#d1242f" },
] as const;

type SchemeId = (typeof SCHEMES)[number]["id"];

const SAMPLE: Record<SchemeId, { ko: string; en: string }> = {
  ed25519:   { ko: "abandon ability able about above absent absorb abstract …", en: "abandon ability able about above absent absorb abstract …" },
  secp256k1: { ko: "abandon ability able about above absent absorb abstract …", en: "abandon ability able about above absent absorb abstract …" },
  secp256r1: { ko: "abandon ability able about above absent absorb abstract …", en: "abandon ability able about above absent absorb abstract …" },
  multisig:  { ko: "[ed25519 pk_a w=1, ed25519 pk_b w=1, ed25519 pk_c w=1], threshold 2", en: "[ed25519 pk_a w=1, ed25519 pk_b w=1, ed25519 pk_c w=1], threshold 2" },
  zklogin:   { ko: "google.sub = 1234567890, client_id = …apps.googleusercontent.com", en: "google.sub = 1234567890, client_id = …apps.googleusercontent.com" },
  passkey:   { ko: "WebAuthn credential id, P-256 디바이스 키", en: "WebAuthn credential id, P-256 device-bound" },
};

const ADDR: Record<SchemeId, string> = {
  ed25519:   "0x9c7d…f3a2",
  secp256k1: "0x1f8a…4c91",
  secp256r1: "0x77e5…b6ce",
  multisig:  "0x42aa…01dd",
  zklogin:   "0xa11c…ef00",
  passkey:   "0x6e30…77b2",
};

export function AddressDerivation({ locale = "ko" }: { locale?: Locale }) {
  const [scheme, setScheme] = useState<SchemeId>("ed25519");
  const s = SCHEMES.find((x) => x.id === scheme)!;

  const labels = locale === "ko"
    ? { header: "Sui 주소 유도", row: { input: "입력", flag: "flag", hash: "해시", address: "주소" }, note: "Sui 주소는 키 방식과 무관하게 모두 32바이트입니다. 다른 건 flag 한 바이트와 입력값뿐입니다. blake2b(flag || pubkey_bytes)를 계산하면 0x로 시작하는 계정 주소가 나옵니다. 멀티시그는 (공개키 리스트, 가중치, 임계값)을 구조화해 해시하고, zkLogin은 iss와 address_seed를 해시하며, 패스키는 WebAuthn P-256 공개키를 해시합니다." }
    : { header: "Sui address derivation", row: { input: "input", flag: "flag", hash: "hash", address: "address" }, note: "Every Sui address is 32 bytes regardless of the keying scheme. Only the flag byte and the input differ. The blake2b hash of flag || pubkey gives you the 0x-prefixed account address. Multisig hashes a structured list of pubkeys + weights + threshold, zkLogin hashes iss + address_seed, and passkey hashes the WebAuthn P-256 public key." };

  return (
    <div className="not-prose my-8 rounded-2xl border border-line bg-surface-soft overflow-hidden">
      <div className="px-5 py-3 border-b border-line flex items-center justify-between flex-wrap gap-2">
        <div className="text-xs font-mono uppercase tracking-wider text-muted">{labels.header}</div>
        <div className="flex flex-wrap gap-1">
          {SCHEMES.map((x) => (
            <button
              key={x.id}
              onClick={() => setScheme(x.id)}
              className={
                "px-2.5 py-1 text-xs rounded-md border transition-colors " +
                (scheme === x.id ? "text-ink" : "border-line text-muted hover:text-ink")
              }
              style={scheme === x.id ? { borderColor: x.color, color: x.color, background: x.color + "11" } : {}}
            >
              {x.label}
            </button>
          ))}
        </div>
      </div>

      <div className="p-6 space-y-3">
        <Row label={labels.row.input} value={SAMPLE[scheme][locale]} mono color={s.color} />
        <Row label={labels.row.flag} value={s.flag} mono color={s.color} />
        <Row label={labels.row.hash} value={`blake2b(${s.flag} || pubkey_bytes)`} mono color="var(--muted)" />
        <motion.div key={scheme} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }}>
          <Row label={labels.row.address} value={ADDR[scheme]} mono color="var(--ink)" big />
        </motion.div>
      </div>

      <div className="px-6 pb-6 text-xs text-muted leading-relaxed">{labels.note}</div>
    </div>
  );
}

function Row({
  label, value, color, mono, big,
}: { label: string; value: string; color: string; mono?: boolean; big?: boolean }) {
  return (
    <div className="flex items-center gap-3 py-1.5 border-b border-line-soft last:border-0">
      <span className="w-16 text-[11px] font-mono uppercase text-muted">{label}</span>
      <span
        className={(mono ? "font-mono " : "") + (big ? "text-base " : "text-sm ") + "truncate"}
        style={{ color }}
      >
        {value}
      </span>
    </div>
  );
}
