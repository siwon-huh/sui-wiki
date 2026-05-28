import type { Locale } from "@/i18n/locale";

export type Topic = {
  slug: string;
  title: { en: string; ko: string };
  blurb: { en: string; ko: string };
  category: "fundamentals" | "move" | "protocol" | "defi" | "frontier";
  reading: { en: string; ko: string };
  /** Decorative thumbnail key, rendered by the article card. */
  thumb:
    | "tx"
    | "wallet"
    | "gas"
    | "publish"
    | "move"
    | "object"
    | "ptb"
    | "mysticeti"
    | "zklogin"
    | "walrus"
    | "predict"
    | "deepbook"
    | "stable"
    | "bridge"
    | "aa"
    | "bcs"
    | "verifier"
    | "econ"
    | "scheduler"
    | "mev";
};

export const topics: Topic[] = [
  {
    slug: "/life-of-a-transaction",
    title: { en: "Life of a Sui Transaction", ko: "트랜잭션의 일생" },
    blurb: {
      en: "Wallet to checkpoint, a tour of fast path, Mysticeti, and final effects.",
      ko: "지갑에서 체크포인트까지, 빠른 경로와 Mysticeti, 최종 효과까지 한 바퀴.",
    },
    category: "fundamentals",
    reading: { en: "12 min", ko: "12분" },
    thumb: "tx",
  },
  {
    slug: "/wallet-seed-phrase",
    title: { en: "Wallets, Seeds, and zkLogin", ko: "지갑, 시드, 그리고 zkLogin" },
    blurb: {
      en: "BIP-39, six keying schemes hashed to 32 bytes, multisig, sponsors, and OAuth identities.",
      ko: "BIP-39, 32바이트로 해시되는 6가지 키 방식, 멀티시그, 스폰서, OAuth 신원까지.",
    },
    category: "fundamentals",
    reading: { en: "9 min", ko: "9분" },
    thumb: "wallet",
  },
  {
    slug: "/gas-fee-explained",
    title: { en: "Gas, Storage, and Rebates", ko: "가스, 스토리지, 그리고 환급" },
    blurb: {
      en: "Reference gas price, computation buckets, the storage fund, and why deleting can pay.",
      ko: "기준 가스 가격, 연산 버킷, 스토리지 펀드, 그리고 지우면 돈을 돌려받는 이유.",
    },
    category: "fundamentals",
    reading: { en: "10 min", ko: "10분" },
    thumb: "gas",
  },
  {
    slug: "/deploy-move-package",
    title: { en: "Publishing a Move Package", ko: "Move 패키지 배포" },
    blurb: {
      en: "From sui move build to an immutable package and an UpgradeCap.",
      ko: "sui move build의 바이트코드부터 불변 패키지와 UpgradeCap까지.",
    },
    category: "move",
    reading: { en: "11 min", ko: "11분" },
    thumb: "publish",
  },
  {
    slug: "/move-basics",
    title: { en: "Move Basics", ko: "Move 기초" },
    blurb: {
      en: "Modules, structs, abilities, references, and Move's safety guarantees.",
      ko: "모듈, 구조체, 능력, 참조. Move의 안전성을 받쳐주는 규칙들.",
    },
    category: "move",
    reading: { en: "12 min", ko: "12분" },
    thumb: "move",
  },
  {
    slug: "/move-deep-dive-1",
    title: { en: "Move Deep Dive I, Objects", ko: "Move 심화 1편, 객체" },
    blurb: {
      en: "UIDs, owned vs shared vs immutable, dynamic ownership, transfer semantics.",
      ko: "UID, 소유/공유/불변, 동적 소유권과 전송 의미론.",
    },
    category: "move",
    reading: { en: "14 min", ko: "14분" },
    thumb: "object",
  },
  {
    slug: "/move-deep-dive-2",
    title: { en: "Move Deep Dive II, PTBs", ko: "Move 심화 2편, PTB" },
    blurb: {
      en: "Programmable Transaction Blocks, dynamic fields, and the hot potato pattern.",
      ko: "Programmable Transaction Block, 동적 필드, 그리고 핫포테이토 패턴.",
    },
    category: "move",
    reading: { en: "13 min", ko: "13분" },
    thumb: "ptb",
  },
  {
    slug: "/mysticeti",
    title: { en: "Mysticeti Consensus", ko: "Mysticeti 합의" },
    blurb: {
      en: "Three-message DAG-based BFT, uncertified blocks, and indirect commits.",
      ko: "세 번의 메시지로 끝나는 DAG 기반 BFT, 미인증 블록, 간접 커밋.",
    },
    category: "protocol",
    reading: { en: "15 min", ko: "15분" },
    thumb: "mysticeti",
  },
  {
    slug: "/zklogin",
    title: { en: "zkLogin", ko: "zkLogin" },
    blurb: {
      en: "OAuth JWT to Groth16 SNARK to a self-custodial Sui address.",
      ko: "OAuth JWT, Groth16 SNARK, 그리고 자기 보관 Sui 주소.",
    },
    category: "protocol",
    reading: { en: "13 min", ko: "13분" },
    thumb: "zklogin",
  },
  {
    slug: "/walrus",
    title: { en: "Walrus Storage", ko: "Walrus 스토리지" },
    blurb: {
      en: "Red Stuff 2D erasure coding, storage nodes, and on-chain challenges.",
      ko: "Red Stuff 2차원 소거 부호, 스토리지 노드, 온체인 챌린지.",
    },
    category: "protocol",
    reading: { en: "11 min", ko: "11분" },
    thumb: "walrus",
  },
  {
    slug: "/deepbook",
    title: { en: "DeepBook v3, the On-Chain CLOB", ko: "DeepBook v3, 온체인 호가창" },
    blurb: {
      en: "Why Sui builds a real order book on chain when everyone else builds AMMs.",
      ko: "다른 체인이 전부 AMM을 짤 때, Sui는 왜 진짜 호가창을 온체인에 올렸나.",
    },
    category: "defi",
    reading: { en: "12 min", ko: "12분" },
    thumb: "deepbook",
  },
  {
    slug: "/native-usdc",
    title: { en: "Sui Native USDC and Stablecoins", ko: "Sui Native USDC와 스테이블코인" },
    blurb: {
      en: "Circle CCTP, mint and burn flows, and the four flavors of stablecoin design.",
      ko: "Circle CCTP, 발행과 소각, 그리고 스테이블코인 설계의 네 가지 변종.",
    },
    category: "defi",
    reading: { en: "11 min", ko: "11분" },
    thumb: "stable",
  },
  {
    slug: "/prediction-markets",
    title: { en: "Prediction Markets on Sui", ko: "Sui로 만드는 예측 시장" },
    blurb: {
      en: "A parimutuel market in Move using shared objects, oracles, and TWAP settlement.",
      ko: "공유 객체, 오라클, TWAP 정산을 활용한 parimutuel 예측 시장.",
    },
    category: "defi",
    reading: { en: "10 min", ko: "10분" },
    thumb: "predict",
  },
  {
    slug: "/bridges",
    title: { en: "Bridges and the Hard Problem of Crossing", ko: "브리지, 그리고 넘는다는 어려움" },
    blurb: {
      en: "Why $2.6B was stolen, how Wormhole and IBC work on Sui, and what comes next.",
      ko: "왜 $2.6B가 도난당했는지, Sui 위의 Wormhole과 IBC, 그리고 다음은 무엇인지.",
    },
    category: "defi",
    reading: { en: "14 min", ko: "14분" },
    thumb: "bridge",
  },
  {
    slug: "/account-abstraction",
    title: {
      en: "Account Abstraction by Construction",
      ko: "처음부터 계정 추상화",
    },
    blurb: {
      en: "Why Sui never needed ERC-4337, and what zkLogin, multisig, and sponsored txs replace.",
      ko: "Sui가 ERC-4337이 필요 없었던 이유. zkLogin, 멀티시그, 스폰서 트랜잭션이 대신한 것.",
    },
    category: "frontier",
    reading: { en: "12 min", ko: "12분" },
    thumb: "aa",
  },
  {
    slug: "/bcs",
    title: {
      en: "BCS, Sui's Wire Format",
      ko: "BCS, Sui의 직렬화 언어",
    },
    blurb: {
      en: "Byte-level layout of every Sui transaction. Decode a real PTB by hand.",
      ko: "모든 Sui 트랜잭션의 바이트 레이아웃. 실제 PTB를 손으로 디코딩해 봅니다.",
    },
    category: "protocol",
    reading: { en: "15 min", ko: "15분" },
    thumb: "bcs",
  },
  {
    slug: "/move-verifier",
    title: {
      en: "The Move Bytecode Verifier",
      ko: "Move 바이트코드 검증기",
    },
    blurb: {
      en: "What Move refuses to compile, and why. The borrow checker and ability rules at link time.",
      ko: "Move가 컴파일을 거절하는 이유들. 차용 검사기와 능력 규칙이 링크 단계에서 하는 일.",
    },
    category: "move",
    reading: { en: "13 min", ko: "13분" },
    thumb: "verifier",
  },
  {
    slug: "/economics",
    title: {
      en: "The Sui Economic Model",
      ko: "Sui의 경제 모델",
    },
    blurb: {
      en: "Inflation, validator rewards, the storage fund's yield, and how SUI's supply curve actually behaves.",
      ko: "인플레이션, 검증자 보상, 스토리지 펀드의 수익, 그리고 SUI 공급 곡선의 실제 모양.",
    },
    category: "protocol",
    reading: { en: "14 min", ko: "14분" },
    thumb: "econ",
  },
  {
    slug: "/parallel-execution",
    title: {
      en: "The Parallel Execution Scheduler",
      ko: "병렬 실행 스케줄러",
    },
    blurb: {
      en: "How Sui's runtime schedules thousands of transactions on many cores without locking the world.",
      ko: "Sui 런타임이 세상을 한꺼번에 잠그지 않고 수천 건의 트랜잭션을 코어에 흩는 방법.",
    },
    category: "protocol",
    reading: { en: "13 min", ko: "13분" },
    thumb: "scheduler",
  },
  {
    slug: "/mev",
    title: {
      en: "MEV on Sui",
      ko: "Sui에서의 MEV",
    },
    blurb: {
      en: "Fast-path immunity, shared-object front-running, DeepBook timing games, and what's structurally impossible.",
      ko: "빠른 경로의 면역성, 공유 객체 front-running, DeepBook 타이밍 게임, 그리고 구조적으로 불가능한 것.",
    },
    category: "frontier",
    reading: { en: "13 min", ko: "13분" },
    thumb: "mev",
  },
];

export const categoryLabel: Record<
  Topic["category"],
  { en: string; ko: string }
> = {
  fundamentals: { en: "Sui fundamentals", ko: "Sui 기초" },
  move: { en: "Move and smart contracts", ko: "Move와 스마트 컨트랙트" },
  protocol: { en: "Protocol deep dive", ko: "프로토콜 깊이 보기" },
  defi: { en: "DeFi mechanics", ko: "DeFi 메커니즘" },
  frontier: { en: "Frontier", ko: "프론티어" },
};

export const categoryAccent: Record<Topic["category"], string> = {
  fundamentals: "var(--accent)",
  move: "var(--warm)",
  protocol: "var(--good)",
  defi: "var(--purple)",
  frontier: "var(--bad)",
};

export const categoryColor: Record<Topic["category"], string> = {
  fundamentals: "text-accent2 bg-accent-bg border-accent-border",
  move: "text-warm bg-warm-bg border-warm-border",
  protocol: "text-good bg-good-bg border-good-border",
  defi: "text-purple bg-purple-bg border-purple-border",
  frontier: "text-bad bg-bad-bg border-bad-border",
};

export const categoryOrder: Topic["category"][] = [
  "fundamentals",
  "move",
  "protocol",
  "defi",
  "frontier",
];

export function topicTitle(slug: string, locale: Locale): string {
  const t = topics.find((x) => x.slug === slug);
  return t ? t.title[locale] : "";
}

export function topicsByCategory() {
  const map: Record<Topic["category"], Topic[]> = {
    fundamentals: [],
    move: [],
    protocol: [],
    defi: [],
    frontier: [],
  };
  for (const t of topics) map[t.category].push(t);
  return map;
}
