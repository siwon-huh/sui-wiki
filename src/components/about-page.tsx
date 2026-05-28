import type { Locale } from "@/i18n/locale";

export function AboutPage({ locale }: { locale: Locale }) {
  if (locale === "ko") {
    return (
      <div className="pt-28 pb-24 mx-auto max-w-3xl px-6 prose-suiviz">
        <p className="text-sm text-accent font-mono uppercase tracking-wider mb-2">소개</p>
        <h1 className="font-display text-4xl md:text-5xl font-semibold tracking-tight text-ink mb-6">
          SUIVIZ는 왜 만들어졌나
        </h1>
        <p className="text-lg text-muted leading-relaxed">
          SUIVIZ는 Sui 블록체인의 시각적인 동반자입니다. Sui의 머릿속 모델은 어렵습니다.
          계정이 아니라 객체, 단일 글로벌 상태가 아니라 병렬 실행, 어떨 때는 합의를 거치지도 않습니다.
          이걸 스펙 PDF만 보고 흡수하기는 쉽지 않습니다. 그래서 이 사이트의 각 장은,
          그림이 더 무거운 일을 할 수 있을 때마다 글을 줄이고 그림을 늘립니다.
        </p>

        <h2>이 사이트가 다루는 것</h2>
        <p>
          개발자들이 실제로 자주 만지는 Sui 스택의 부분들로 11개의 인터랙티브 챕터를 묶었습니다.
          트랜잭션이 어떻게 살아나고 죽는지, Move 객체란 정확히 무엇인지, 가스와 스토리지 환급이
          어떻게 맞물리는지, Mysticeti가 어떻게 세 번의 메시지로 합의에 도달하는지, zkLogin이
          어떻게 구글 로그인을 Ed25519 서명으로 바꿔주는지, Walrus가 어떻게 데이터를 체인에 올리지
          않고도 저장하는지.
        </p>
        <p>
          모든 챕터는 같은 흐름을 따릅니다. 하나의 직관, 인터랙티브 위젯, 표준이 되는 Move 또는
          TypeScript 스니펫, 그리고 이게 실제로 무엇을 의미하는지 짧은 마무리 한두 문장.
        </p>

        <h2>이 사이트가 다루지 않는 것</h2>
        <p>
          SUIVIZ는 Sui 공식 문서가 아닙니다. <code>sui_types</code>, Mysticeti 논문, zkLogin
          스펙을 대체하지 못합니다. 왜 이렇게 되어 있는지는 알려드릴 수 있지만, 권위 있는 답은
          저쪽에 있습니다. 각 챕터는 해당 원전으로 가는 링크를 함께 답니다.
        </p>

        <h2>기준 시점</h2>
        <p>
          메인넷 프로토콜 v86, 2026년 5월 28일 시점입니다. 기준 가스 가격, 바이트당 스토리지 가격,
          검증자 수 같은 수치는 그 스냅샷의 값입니다. Move 언어는 2024 에디션 그대로이고, PTB
          인코딩은 <code>sui-sdk</code> v1.36을 따릅니다.
        </p>

        <h2>출처</h2>
        <p>
          이더리움에 같은 일을 먼저 해낸 <a href="https://ethviz.xyz">ETHVIZ</a>에서 영감을 받았습니다.
          Mysten Labs나 Sui Foundation과 직접 관련은 없습니다. 오류가 있다면 저자에게 책임이 있습니다.
        </p>
      </div>
    );
  }

  return (
    <div className="pt-28 pb-24 mx-auto max-w-3xl px-6 prose-suiviz">
      <p className="text-sm text-accent font-mono uppercase tracking-wider mb-2">About</p>
      <h1 className="font-display text-4xl md:text-5xl font-semibold tracking-tight text-ink mb-6">
        Why SUIVIZ exists
      </h1>
      <p className="text-lg text-muted leading-relaxed">
        SUIVIZ is a visual companion to the Sui blockchain. Sui's mental model is hard to absorb
        from spec PDFs alone. State is an object instead of an account, execution is parallel instead
        of one global state machine, and consensus is sometimes skipped entirely. The pages here trade
        words for diagrams whenever a diagram can carry more weight.
      </p>

      <h2>What this is</h2>
      <p>
        Eleven interactive chapters walk through the parts of the Sui stack you actually touch as a
        developer. How a transaction lives and dies. What a Move object really is. How gas and storage
        rebate fit together. How Mysticeti reaches consensus in three messages. How zkLogin turns a
        Google sign-in into an Ed25519 signature. How Walrus stores data without putting it on chain.
      </p>
      <p>
        Every chapter follows the same loop. A single idea, an interactive widget, the canonical Move
        or TypeScript snippet, and a sentence or two on what it means in practice.
      </p>

      <h2>What this is not</h2>
      <p>
        SUIVIZ is not the Sui documentation. It is not a substitute for reading <code>sui_types</code>,
        the Mysticeti paper, or the zkLogin spec. It can tell you why something is the way it is, but
        the authoritative answer lives in those places. Each chapter links out.
      </p>

      <h2>How current is this?</h2>
      <p>
        Snapshotted to mainnet protocol v86 on May 28, 2026. Numbers like reference gas price, storage
        cost per byte, and validator count reflect the network at that snapshot. The Move surface is
        unchanged from the 2024 edition. PTB encoding follows <code>sui-sdk</code> v1.36.
      </p>

      <h2>Credits</h2>
      <p>
        Inspired by <a href="https://ethviz.xyz">ETHVIZ</a>, which did the same thing for Ethereum first.
        Not affiliated with Mysten Labs or the Sui Foundation. Mistakes are mine.
      </p>
    </div>
  );
}
