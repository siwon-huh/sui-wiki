import type { Locale } from "@/i18n/locale";

type Section = {
  titleKo: string;
  titleEn: string;
  items: {
    name: string;
    url: string;
    noteKo: string;
    noteEn: string;
  }[];
};

const SECTIONS: Section[] = [
  {
    titleKo: "공식",
    titleEn: "Official",
    items: [
      {
        name: "Sui docs",
        url: "https://docs.sui.io",
        noteKo: "정전. Move 책, JSON-RPC, 검증자 운영 등 모든 표준 자료가 여기 있습니다.",
        noteEn: "Canonical reference. The Move book, JSON-RPC, validator setup, everything.",
      },
      {
        name: "sui repository",
        url: "https://github.com/MystenLabs/sui",
        noteKo: "Rust로 작성된 전체 구현. crates/sui-types와 crates/sui-framework부터 보세요.",
        noteEn: "The full implementation in Rust. Start with crates/sui-types and crates/sui-framework.",
      },
      {
        name: "Move book",
        url: "https://move-book.com",
        noteKo: "Damir Shamanaev와 Daniil Pogorelov가 만든 공개 Move 튜토리얼. 사실상의 표준 안내서.",
        noteEn: "Damir Shamanaev and Daniil Pogorelov's open Move tutorial. The de facto guide.",
      },
      {
        name: "Sui SDK (TypeScript)",
        url: "https://sdk.mystenlabs.com",
        noteKo: "@mysten/sui SDK, PTB 빌더, BCS 참조 문서.",
        noteEn: "The @mysten/sui SDK, the PTB builder, and BCS reference.",
      },
    ],
  },
  {
    titleKo: "프로토콜 논문",
    titleEn: "Protocol papers",
    items: [
      {
        name: "Mysticeti",
        url: "https://arxiv.org/abs/2310.14821",
        noteKo: "지금 Sui가 쓰는 합의. 세 번의 메시지로 끝나는 DAG 기반 BFT.",
        noteEn: "The consensus Sui runs today. DAG-based BFT in three messages.",
      },
      {
        name: "Narwhal and Bullshark",
        url: "https://arxiv.org/abs/2105.11827",
        noteKo: "Mysticeti 이전에 Sui가 쓰던 멤풀과 DAG 합의 짝.",
        noteEn: "The mempool plus DAG-consensus pair Sui used before Mysticeti.",
      },
      {
        name: "FastPay",
        url: "https://arxiv.org/abs/2003.11506",
        noteKo: "Sui의 빠른 경로(fast path)가 뿌리내린 단일-쓰기 정산 프로토콜.",
        noteEn: "The single-writer settlement protocol Sui's fast path descends from.",
      },
      {
        name: "zkLogin",
        url: "https://docs.sui.io/concepts/cryptography/zklogin",
        noteKo: "Groth16 기반 회로와 서명 방식의 정의.",
        noteEn: "The Groth16-based circuit and the signature scheme.",
      },
      {
        name: "Walrus whitepaper",
        url: "https://docs.walrus.site/walrus.pdf",
        noteKo: "Red Stuff 소거 부호, 저장 및 읽기 가격 모델.",
        noteEn: "Red Stuff erasure coding, storage and read pricing.",
      },
    ],
  },
  {
    titleKo: "Move 학습",
    titleEn: "Move learning",
    items: [
      {
        name: "Sui Move by example",
        url: "https://examples.sui.io",
        noteKo: "공유 객체, 동적 필드, witness까지 짧은 레시피들.",
        noteEn: "Snippet-sized recipes for shared objects, dynamic fields, and witnesses.",
      },
      {
        name: "Move analyzer (LSP)",
        url: "https://github.com/MystenLabs/sui/tree/main/external-crates/move/crates/move-analyzer",
        noteKo: "공식 언어 서버 구현.",
        noteEn: "The official language server.",
      },
    ],
  },
  {
    titleKo: "라이브 데이터",
    titleEn: "Live data",
    items: [
      {
        name: "SuiVision",
        url: "https://suivision.xyz",
        noteKo: "객체와 모듈 단위까지 들어가는 익스플로러.",
        noteEn: "Block explorer with deep object and module lookups.",
      },
      {
        name: "SuiScan",
        url: "https://suiscan.xyz",
        noteKo: "또 다른 익스플로러. 검증자와 스테이킹 데이터에 강점.",
        noteEn: "Alternative explorer. Strong on validator and stake data.",
      },
      {
        name: "DeepBook v3 dashboards",
        url: "https://deepbook.tech",
        noteKo: "온체인 CLOB의 거래량과 호가창 깊이.",
        noteEn: "On-chain CLOB volume and order book depth.",
      },
    ],
  },
];

export function ResourcesPage({ locale }: { locale: Locale }) {
  const isKo = locale === "ko";
  return (
    <div className="pt-28 pb-24 mx-auto max-w-3xl px-6">
      <p className="text-sm text-accent font-mono uppercase tracking-wider mb-2">
        {isKo ? "자료" : "Resources"}
      </p>
      <h1 className="font-display text-4xl md:text-5xl font-semibold tracking-tight text-ink mb-4">
        {isKo ? "더 깊이 파고들 곳" : "Where to go next"}
      </h1>
      <p className="text-lg text-muted leading-relaxed mb-12">
        {isKo
          ? "SUIVIZ는 시각 레이어입니다. 더 깊은 내용은 아래 원전 자료들이 가지고 있습니다."
          : "SUIVIZ is the visual layer. These are the canonical sources that go deeper than anything here can."}
      </p>

      <div className="space-y-12">
        {SECTIONS.map((s) => (
          <div key={s.titleEn}>
            <h2 className="font-display text-xl font-semibold text-ink mb-4">
              {isKo ? s.titleKo : s.titleEn}
            </h2>
            <div className="space-y-1">
              {s.items.map((it) => (
                <a
                  key={it.url}
                  href={it.url}
                  target="_blank"
                  rel="noreferrer"
                  className="block rounded-lg border border-line bg-surface-soft hover:bg-surface hover:border-accent-border p-4 transition-colors"
                >
                  <div className="flex items-baseline justify-between">
                    <div className="text-ink font-medium">{it.name}</div>
                    <div className="text-[11px] font-mono text-muted truncate ml-3 max-w-[40%]">
                      {it.url.replace(/^https?:\/\//, "")}
                    </div>
                  </div>
                  <div className="text-sm text-muted mt-1 leading-relaxed">
                    {isKo ? it.noteKo : it.noteEn}
                  </div>
                </a>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
