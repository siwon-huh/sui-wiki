import type { Locale } from "./locale";

type Dict = {
  nav: { articles: string; about: string; resources: string };
  footer: {
    tagline: string;
    learn: string;
    move: string;
    project: string;
    suiDocs: string;
    allArticles: string;
    not_affiliated: string;
  };
  shell: {
    backToArticles: string;
    prev: string;
    next: string;
    readingTime: (m: string) => string;
  };
  home: {
    badge: string;
    titleA: string;
    titleB: string;
    sub: string;
    start: string;
    allTopics: string;
    chapters: string;
    chapterCount: string;
    whyTitle: string;
    why: string;
    statLatency: string;
    statLatencyNote: string;
    statTps: string;
    statTpsNote: string;
    statTx: string;
    statTxNote: string;
  };
  meta: {
    siteTitle: string;
    siteDesc: string;
  };
  articles: {
    title: string;
    sub: string;
    count: (n: number) => string;
  };
  about: { title: string; kicker: string };
  resources: { title: string; kicker: string; sub: string };
};

const en: Dict = {
  nav: { articles: "Articles", about: "About", resources: "Resources" },
  footer: {
    tagline:
      "An interactive visual explainer for the Sui blockchain. Mainnet behavior as of May 28, 2026.",
    learn: "Learn",
    move: "Move",
    project: "Project",
    suiDocs: "Sui docs",
    allArticles: "All articles",
    not_affiliated:
      "Not affiliated with Mysten Labs or the Sui Foundation.",
  },
  shell: {
    backToArticles: "All articles",
    prev: "Previous",
    next: "Next",
    readingTime: (m) => `${m} read`,
  },
  home: {
    badge: "mainnet, protocol v86, 2026/05/28",
    titleA: "The Sui blockchain,",
    titleB: "visually explained.",
    sub:
      "An interactive explainer for objects, Move, Mysticeti, zkLogin, Walrus, gas, and PTBs. Hands-on visualizations and code that match mainnet behavior as of May 2026.",
    start: "Start with Life of a Transaction",
    allTopics: "All topics",
    chapters: "All chapters",
    chapterCount: "15 articles",
    whyTitle: "Why a Sui explainer?",
    why:
      "Sui flips most of the assumptions an Ethereum developer carries in their head. The unit of state is an object, not an account. Ownership lives in the type system. Consensus is sometimes optional. The same gas coin both pays and receives a rebate. SUIVIZ gives those ideas a visual grammar so they stop being surprises.",
    statLatency: "~390 ms",
    statLatencyNote: "Mysticeti, mainnet 2026/05",
    statTps: "297 K TPS",
    statTpsNote: "Internal load testing, parallel execution",
    statTx: "0.0007 SUI",
    statTxNote: "Typical 2-object transfer, ~200 B delta",
  },
  meta: {
    siteTitle: "SUIVIZ, Interactive Visual Sui Explainer",
    siteDesc:
      "Objects, Move, Mysticeti, zkLogin, Walrus. Explained with hands-on visualizations.",
  },
  articles: {
    title: "All articles",
    sub:
      "Every chapter of SUIVIZ in one place. Start with the fundamentals if you are new to Sui, or jump into Mysticeti or Walrus if you came for the protocol.",
    count: (n) => `${n} articles`,
  },
  about: { kicker: "About", title: "Why SUIVIZ exists" },
  resources: {
    kicker: "Resources",
    title: "Where to go next",
    sub:
      "SUIVIZ is the visual layer. These are the canonical sources that go deeper than anything here can.",
  },
};

const ko: Dict = {
  nav: { articles: "글 목록", about: "소개", resources: "자료" },
  footer: {
    tagline:
      "Sui 블록체인을 시각적으로 풀어쓴 인터랙티브 설명서. 2026년 5월 28일 메인넷 기준.",
    learn: "기초",
    move: "Move",
    project: "프로젝트",
    suiDocs: "Sui 공식 문서",
    allArticles: "전체 글 목록",
    not_affiliated:
      "Mysten Labs 또는 Sui Foundation과 직접적인 관련은 없습니다.",
  },
  shell: {
    backToArticles: "글 목록으로",
    prev: "이전",
    next: "다음",
    readingTime: (m) => `읽는 데 ${m}`,
  },
  home: {
    badge: "메인넷, 프로토콜 v86, 2026/05/28",
    titleA: "Sui 블록체인,",
    titleB: "시각적으로 풀어쓴 설명서.",
    sub:
      "객체, Move, Mysticeti, zkLogin, Walrus, 가스, PTB까지 직접 만져보며 익히는 Sui 인터랙티브 설명서. 2026년 5월 메인넷 동작 그대로 적혀있습니다.",
    start: "‘트랜잭션의 일생’부터 시작하기",
    allTopics: "전체 주제",
    chapters: "모든 챕터",
    chapterCount: "15편",
    whyTitle: "왜 Sui 설명서인가?",
    why:
      "Sui는 Ethereum 개발자가 머릿속에 가지고 있는 전제를 거의 다 뒤집습니다. 상태의 단위는 계정이 아니라 객체입니다. 소유권은 타입 시스템 안에 있습니다. 합의는 늘 거치는 게 아닙니다. 가스 코인 하나가 지불도 하고 환급도 받습니다. SUIVIZ는 이런 아이디어들이 더 이상 ‘놀라움’이 되지 않도록 시각적인 문법을 입혀줍니다.",
    statLatency: "약 390 ms",
    statLatencyNote: "Mysticeti, 2026/05 메인넷",
    statTps: "297 K TPS",
    statTpsNote: "병렬 실행 내부 부하 테스트",
    statTx: "0.0007 SUI",
    statTxNote: "일반 2객체 전송, 약 200 B 변동",
  },
  meta: {
    siteTitle: "SUIVIZ, Sui 인터랙티브 시각 설명서",
    siteDesc:
      "객체, Move, Mysticeti, zkLogin, Walrus를 직접 만지며 익히는 Sui 설명서.",
  },
  articles: {
    title: "전체 글 목록",
    sub:
      "SUIVIZ의 모든 챕터입니다. Sui가 처음이라면 기초부터, 프로토콜이 궁금하다면 Mysticeti나 Walrus로 바로 가세요.",
    count: (n) => `${n}편`,
  },
  about: { kicker: "소개", title: "SUIVIZ는 왜 만들어졌나" },
  resources: {
    kicker: "자료",
    title: "더 깊이 파고들 곳",
    sub:
      "SUIVIZ는 시각 레이어입니다. 더 깊은 내용은 아래 원전 자료들이 가지고 있습니다.",
  },
};

const dicts: Record<Locale, Dict> = { ko, en };

export function dict(locale: Locale): Dict {
  return dicts[locale];
}
