"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import type { Locale } from "@/i18n/locale";

type Step = {
  title: { ko: string; en: string };
  actor: string;
  detail: { ko: string; en: string };
};

const STEPS: Step[] = [
  {
    title: { ko: "임시 키쌍", en: "Ephemeral keypair" },
    actor: "wallet",
    detail: {
      en: "The wallet generates a fresh Ed25519 keypair valid for a few epochs. Its public key is hashed into a nonce.",
      ko: "지갑이 며칠 동안만 쓸 Ed25519 키쌍을 새로 만듭니다. 공개키를 해시해 nonce에 박아 넣습니다.",
    },
  },
  {
    title: { ko: "OAuth 로그인", en: "OAuth login" },
    actor: "openid",
    detail: {
      en: "The user signs in to Google, Twitch, Facebook, or Apple. The provider returns a JWT whose nonce field commits to the ephemeral pubkey.",
      ko: "사용자가 Google, Twitch, Facebook, Apple 중 하나로 로그인합니다. 공급자는 nonce 필드가 임시 공개키에 묶여 있는 JWT를 돌려줍니다.",
    },
  },
  {
    title: { ko: "솔트와 주소 시드", en: "Salt and address seed" },
    actor: "salt service",
    detail: {
      en: "A salt service (or a self-custodied store) returns a 16-byte user salt. address_seed = poseidon(sub, salt, aud, iss). Same Google account, same Sui address across devices.",
      ko: "솔트 서비스나 사용자가 직접 보관하는 저장소에서 16바이트 솔트를 받아옵니다. address_seed = poseidon(sub, salt, aud, iss). 같은 구글 계정이면 어느 기기에서든 같은 Sui 주소가 나옵니다.",
    },
  },
  {
    title: { ko: "Groth16 SNARK", en: "Groth16 SNARK" },
    actor: "prover",
    detail: {
      en: "A Groth16 zk-SNARK proves the JWT was signed by the provider, its nonce commits to the ephemeral key, and address_seed is the hash of (sub, iss, aud, salt). About 5 kB of proof.",
      ko: "Groth16 zk-SNARK가 세 가지를 한 번에 증명합니다. JWT가 공급자의 서명을 받았다는 것, 그 nonce가 임시 키에 묶여 있다는 것, address_seed가 (sub, iss, aud, salt)의 해시라는 것. 증명 크기는 약 5 kB.",
    },
  },
  {
    title: { ko: "Sui 주소", en: "Sui address" },
    actor: "chain",
    detail: {
      en: "address = blake2b(0x05 || iss || address_seed). Transactions are signed by the ephemeral key with the zk proof attached, and validators check both.",
      ko: "address = blake2b(0x05 || iss || address_seed). 트랜잭션은 임시 키로 서명하고 zk 증명을 함께 붙입니다. 검증자는 두 가지를 모두 확인합니다.",
    },
  },
];

export function ZkLoginFlow({ locale = "ko" }: { locale?: Locale }) {
  const [step, setStep] = useState(0);
  return (
    <div className="not-prose my-8 rounded-2xl border border-line bg-surface-soft overflow-hidden">
      <div className="px-5 py-3 border-b border-line flex items-center justify-between">
        <div className="text-xs font-mono uppercase tracking-wider text-muted">
          {locale === "ko" ? "zkLogin 서명 흐름, 단계 클릭" : "zkLogin signature flow, click a step"}
        </div>
        <div className="text-[11px] font-mono text-muted">
          {step + 1} / {STEPS.length}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-5 gap-0">
        <div className="md:col-span-2 border-b md:border-b-0 md:border-r border-line">
          {STEPS.map((s, i) => (
            <button
              key={i}
              onClick={() => setStep(i)}
              className={cn(
                "w-full text-left px-4 py-3 border-b border-line-soft last:border-0 transition-colors",
                step === i ? "bg-accent-bg" : "hover:bg-surface2",
              )}
            >
              <div className="flex items-baseline gap-2">
                <span
                  className={cn(
                    "h-5 w-5 rounded-full text-[10px] font-mono inline-flex items-center justify-center",
                    step === i ? "bg-accent text-white" : "bg-line text-muted",
                  )}
                >
                  {i + 1}
                </span>
                <div>
                  <div className={cn("text-sm font-medium", step === i ? "text-ink" : "text-inkSoft")}>
                    {s.title[locale]}
                  </div>
                  <div className="text-[11px] font-mono text-muted">{s.actor}</div>
                </div>
              </div>
            </button>
          ))}
        </div>

        <div className="md:col-span-3 p-6 min-h-[260px]">
          <motion.div
            key={step}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25 }}
          >
            <div className="text-xs font-mono uppercase tracking-wider text-accent2 mb-2">
              {STEPS[step].actor}
            </div>
            <div className="text-lg text-ink font-semibold mb-3">{STEPS[step].title[locale]}</div>
            <p className="text-sm text-muted leading-relaxed">{STEPS[step].detail[locale]}</p>

            <pre className="mt-5 text-[12px] font-mono text-accent2 bg-bg-glass border border-line rounded-lg p-4 overflow-x-auto">
{render(step)}
            </pre>
          </motion.div>
        </div>
      </div>
    </div>
  );
}

function render(step: number) {
  switch (step) {
    case 0:
      return `eph = Ed25519::generate()
nonce = blake2b(eph.pk || max_epoch || randomness)`;
    case 1:
      return `# Provider returns:
{
  "iss": "https://accounts.google.com",
  "aud": "<your-client-id>",
  "sub": "1234567890",
  "nonce": "<nonce>",
  "exp": 1748467200
}`;
    case 2:
      return `salt   = 0x4f8c…   // 16 bytes, never on-chain
seed   = poseidon(sub, iss, aud, salt)`;
    case 3:
      return `proof = Groth16::prove(
  jwt_signed_by_provider,
  nonce_commits_to(eph.pk),
  seed_matches(sub, iss, aud, salt)
)   // ~5 kB`;
    case 4:
      return `address = blake2b(0x05 || iss || seed)
        = 0xa11ce…
signature = (eph_sig, proof, addr_seed, jwt_meta)`;
  }
  return "";
}
