import { PageShell } from "@/components/page-shell";
import { CodeBlock } from "@/components/code-block";
import { Callout } from "@/components/callout";
import { Chip } from "@/components/chip";
import { BridgeTrust } from "@/components/diagram/bridge-trust";
import type { Locale } from "@/i18n/locale";

const slug = "/bridges";

export function BridgesArticle({ locale }: { locale: Locale }) {
  if (locale === "ko") {
    return (
      <PageShell
        locale="ko"
        slug={slug}
        kicker="DeFi 메커니즘"
        title="브리지, 그리고 ‘넘는다’는 어려움"
        reading="14분"
        intro={
          <>
            크로스체인 해킹은 누적 약 $2.6B 이상의 피해를 냈습니다. 이런 사고가 자주 나는
            이유는 단순합니다. 브리지가 트랜잭션을 ‘재구성’하는 일이거든요. Sui는 어떤
            브리지를 받아들였고, 그 각각이 어떤 위협 모델을 가지는지, 그리고 ‘진짜 안전한
            크로스체인’은 무엇으로 향하고 있는지 짚습니다.
          </>
        }
      >
        <h2>1. 브리지가 정확히 무슨 일을 하는가</h2>
        <p>
          A 체인에 있는 자산을 B 체인에서 쓰려면, 둘 중 하나입니다.
        </p>
        <ul>
          <li>
            <strong>Lock-and-mint.</strong> A에서 자산을 잠그고, B에서 그에 대한 wrapped
            토큰을 발행. 누군가는 A 쪽의 잠금을 신뢰해야 합니다.
          </li>
          <li>
            <strong>Burn-and-mint.</strong> A에서 자산을 소각하고, B에서 그만큼 새로 발행.
            발행 권한이 양쪽에 있는 자산만 가능. USDC의 CCTP가 이 모델.
          </li>
          <li>
            <strong>Liquidity pool.</strong> 양쪽에 유동성을 미리 깔아 두고, 사용자가 한쪽에
            입금하면 다른 쪽에서 출금되는 방식. Across, Stargate 등이 이 모델.
          </li>
        </ul>

        <p>
          어느 경우든 ‘A에서 일어난 일’을 ‘B 쪽 컨트랙트’에 알려 줘야 합니다. 그 정보를
          전달하는 메시지 레이어가 브리지의 진짜 뇌입니다.
        </p>

        <h2>2. 메시지 레이어의 위협 모델</h2>
        <p>
          A의 어떤 일을 B가 ‘봤다’고 받아들일 때, 누가 보증하느냐가 안전성의 한계를
          정합니다.
        </p>

        <BridgeTrust locale="ko" />

        <div className="not-prose my-6 grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Card
            title="외부 검증자 집합 (가장 흔함)"
            desc="브리지가 자체적으로 모아 둔 검증자 N명 중 M명이 서명하면 메시지가 유효. M명이 짜고 키를 조작하면 자산을 훔칠 수 있다. Wormhole 19/19 키 도난 직전이 이런 모델."
            tone="warn"
          />
          <Card
            title="옵티미스틱 (challenger 기반)"
            desc="누군가 메시지를 제출하면 챌린지 기간(보통 30분~7일) 동안 누구나 사기 증명을 낼 수 있다. 챌린저가 게으르면 안 막힌다."
            tone="warn"
          />
          <Card
            title="ZK proof"
            desc="A 체인의 합의 결과 자체를 SNARK/STARK로 증명. 안전성이 암호학적이지만 회로가 무겁고 새 체인 지원이 느리다."
            tone="good"
          />
          <Card
            title="네이티브 컨센서스 공유 (IBC)"
            desc="양쪽 체인이 같은 light client를 서로 돌려, 상대의 합의를 직접 검증. PoS 체인끼리 가능. 가장 단단하지만 가장 비싸다."
            tone="good"
          />
        </div>

        <h2>3. 부검: 왜 그 $2.6B가 사라졌나</h2>
        <ul>
          <li>
            <strong>Ronin ($624M, 2022).</strong> 9명 검증자 중 5명만 모이면 메시지가
            통과. 공격자가 5개 키를 동시에 손에 넣었음.
          </li>
          <li>
            <strong>Wormhole ($321M, 2022).</strong> 솔라나 측 컨트랙트의 서명 검증 함수가
            업그레이드 직후 임시로 비활성화된 상태였고, 공격자가 빈 서명으로 wrapped ETH를
            발행했음.
          </li>
          <li>
            <strong>Nomad ($190M, 2022).</strong> 머클 루트 0(빈 값)이 ‘이미 처리됨’으로
            취급되는 버그. 누구나 메시지를 통과시킬 수 있게 됨. 군중이 빠르게 다 빼냄.
          </li>
          <li>
            <strong>Multichain ($126M, 2023).</strong> 회사 CEO가 키를 단독 관리한 정황.
            CEO가 사라진 뒤 자산이 함께 사라짐.
          </li>
          <li>
            <strong>Harmony Horizon ($100M, 2022).</strong> 2/5 임계값 멀티시그. 공격자가
            2개 키를 손에 넣음.
          </li>
        </ul>

        <p>
          공통점은 ‘메시지 검증을 누가 하는가’의 신뢰가 키 하나 또는 소수에 집중돼 있던
          점입니다. 브리지의 안전 가정은 ‘이 N명이 짜고 들지 않는다’이고, 그게 무너지면
          코드가 아무리 단단해도 자산이 나갑니다.
        </p>

        <h2>4. Sui 위의 브리지들</h2>

        <h3>Wormhole NTT</h3>
        <p>
          Sui에 가장 먼저 들어온 메시지 브리지. 19명의 검증자(Guardian)가 메시지에 서명하고,
          13/19 임계값입니다. 토큰을 자체적으로 wrap 하던 기존 모델 대신, 발행자가 자기
          토큰을 ‘Native Token Transfer(NTT)’로 등록해 burn-and-mint 흐름을 만들 수
          있게 진화했습니다. Sui native USDC가 사실상 이 패턴입니다.
        </p>

        <h3>IBC via Polymer / Composable Stride</h3>
        <p>
          Cosmos 진영의 IBC가 Sui에 들어오는 경로는 두 가지입니다. 하나는 Composable의
          Sui-Polkadot IBC light client, 다른 하나는 Polymer 같은 IBC ‘하이프 노드’를
          통한 우회. IBC는 양쪽 체인의 합의를 light client로 직접 검증하므로 검증자 집합에
          대한 신뢰가 필요 없습니다. 다만 PoS 체인끼리만 가능합니다.
        </p>

        <h3>CCTP (Circle)</h3>
        <p>
          USDC 전용. Burn-and-mint이라서 자산 자체는 ‘갇혀’ 있지 않습니다. Circle의
          attestation 서비스가 메시지를 서명해 줍니다. 신뢰의 단점이 ‘USDC 발행자 = Circle’과
          같다는 점에 모입니다. 발행자에 위탁한 신뢰 그 이상이 추가되지 않는 셈입니다.
        </p>

        <h3>LayerZero v2</h3>
        <p>
          Sui에 2024년 말 통합. 메시지마다 사용자가 직접 Oracle과 Relayer를 고르는 모델.
          공격자는 동시에 둘 다 손에 넣어야 합니다. 다만 Oracle/Relayer가 같은 운영자라면
          분리된 신뢰는 환상에 가깝습니다.
        </p>

        <h2>5. Sui Bridge (Mysten 공식)</h2>
        <p>
          2024년에 Mysten Labs와 Sui Foundation이 직접 만든 ‘Sui Bridge’가 있습니다. 검증자
          집합이 곧 Sui 본 체인의 검증자 집합과 동일합니다. 메시지 서명에 별도 키 셋이
          끼지 않고, Sui 검증자가 그대로 브리지 메시지에 서명합니다.
        </p>

        <CodeBlock
          lang="move"
          filename="개념도"
          code={`module bridge::message {
    /// Sui로 들어오는 메시지
    public struct InboundMessage has copy, drop, store {
        source_chain: u8,        // 1 = Ethereum, …
        nonce: u64,
        sender: vector<u8>,      // source-chain address
        recipient: address,      // Sui address
        token_id: u8,
        amount: u64,
    }

    public fun consume(
        msg: InboundMessage,
        // 2f+1의 Sui 검증자 서명 다발
        sigs: vector<BridgeSignature>,
        committee: &BridgeCommittee,
    ): Coin<BridgedToken> {
        committee::verify(committee, &msg, &sigs);
        // … 새 코인 발행 …
    }
}`}
        />

        <p>
          위협 모델이 Sui 자체와 같아진다는 점이 가장 큰 장점입니다. ‘Sui가 합의에 도달할
          수 있다면 브리지도 안전하다’. 단점은 ‘다른 쪽 체인의 신뢰 모델’은 여전히 그 체인의
          몫이라는 것. Ethereum 측에 잠긴 ETH는 결국 Ethereum 컨트랙트가 안전해야
          유효합니다.
        </p>

        <h2>6. 인텐트 기반 ‘브리지 없는 브리지’</h2>
        <p>
          최근 2년의 흐름은 메시지 브리지를 줄이고 <strong>인텐트 + solver</strong> 모델로
          가는 쪽입니다. 사용자가 ‘이쪽에 100 USDC 내고 저쪽에서 100 USDC 받고 싶다’는
          의도(intent)에 서명하면, solver 네트워크가 양쪽에서 거래를 동시에 채워 줍니다.
          A→B 자산 이동이 실제로 일어나는 게 아니라, solver의 양쪽 재고가 재조정되는
          거죠.
        </p>

        <p>
          Across, CowSwap CoW Bridge, deBridge 같은 시스템이 이 패턴이고, 2026년 들어서는
          Sui 측의 7K, Aftermath Bridge가 이 방향으로 갑니다. 사용자에게는 ‘몇 초 만에
          크로스체인’이라는 UX고, 안전성은 solver가 양쪽 잔고를 갱신하기 전 단계의
          atomic-or-revert 보장에 달려 있습니다.
        </p>

        <Callout variant="key" locale="ko">
          ‘브리지’의 미래는 점점 ‘브리지가 안 보이는 사용자 경험’으로 갑니다. 메시지 브리지는
          여전히 뒷단에서 정산을 합니다만, 사용자는 더 이상 wrapped 토큰의 종류를 외울
          필요가 없어집니다.
        </Callout>

        <h2>7. 사용자가 점검할 것</h2>
        <ul>
          <li>
            <strong>받는 자산이 native인가 wrapped인가.</strong> wrapped면 브리지의 안전 가정을
            함께 떠안습니다.
          </li>
          <li>
            <strong>검증자/서명자 집합의 크기와 분산.</strong> 5/9가 같은 회사면 1명짜리
            multisig과 다를 게 없습니다.
          </li>
          <li>
            <strong>최근 감사 + 인센티브 정렬.</strong> Bridge 운영자가 망해도 손해를 똑같이
            보는 구조인지.
          </li>
          <li>
            <strong>해킹 발생 시 보상 메커니즘.</strong> 보험 풀, 검증자 슬래시, 발행자
            보증 중 무엇이 깔려 있는지.
          </li>
        </ul>

        <Callout variant="good" locale="ko" title="요약">
          크로스체인은 본질적으로 신뢰의 외주입니다. 외부 검증자 셋, 옵티미스틱 챌린저,
          ZK proof, 네이티브 light client 순으로 신뢰 가정이 줄어듭니다. Sui는 native USDC
          (CCTP), Wormhole, Sui Bridge(자체 검증자 집합), LayerZero, IBC까지 다양한 옵션을
          받았고, 흐름은 솔버 기반 인텐트 모델로 가고 있습니다. 사용자는 무엇이든 ‘native인가
          wrapped인가’부터 확인하세요.
        </Callout>
      </PageShell>
    );
  }

  return (
    <PageShell
      locale="en"
      slug={slug}
      kicker="DeFi mechanics"
      title="Bridges and the hard problem of crossing"
      reading="14 min"
      intro={
        <>
          Cross-chain hacks have drained at least $2.6B cumulatively. The reason they
          happen so often is simple. Bridging is the act of "re-instantiating" a
          transaction across two chains. This chapter walks Sui's bridge options, what
          each trust model gets you, and where things are headed.
        </>
      }
    >
      <h2>1. What a bridge actually does</h2>
      <p>To use an asset from chain A on chain B, you do one of three things.</p>
      <ul>
        <li>
          <strong>Lock-and-mint.</strong> Lock on A, mint a wrapped token on B. Someone
          has to be trusted with the lock on A.
        </li>
        <li>
          <strong>Burn-and-mint.</strong> Burn on A, mint on B. Only possible for assets
          whose issuer holds mint authority on both sides. USDC's CCTP is this model.
        </li>
        <li>
          <strong>Liquidity pool.</strong> Pre-fund both sides. User deposits on A, gets
          paid out on B from the pool there. Across, Stargate, others.
        </li>
      </ul>

      <p>
        In all cases, "something happened on A" has to be communicated to a contract on
        B. The message layer that carries that information is the bridge's actual brain.
      </p>

      <h2>2. Message-layer threat models</h2>
      <p>
        Whoever attests "A's event happened" defines the safety ceiling.
      </p>

      <BridgeTrust locale="en" />

      <div className="not-prose my-6 grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Card
          title="External validator set (most common)"
          desc="M of N bridge-specific validators sign the message. If M collude or their keys leak, funds are gone. Wormhole's 13/19 set is this shape."
          tone="warn"
        />
        <Card
          title="Optimistic (challenger-based)"
          desc="Anyone posts a message, anyone can post a fraud proof during a challenge window (30 min to 7 days). Safe only if challengers are active."
          tone="warn"
        />
        <Card
          title="ZK proof"
          desc="Prove the source chain's consensus with a SNARK or STARK. Cryptographic safety, but heavy circuits and slow to support new chains."
          tone="good"
        />
        <Card
          title="Native consensus sharing (IBC)"
          desc="Both chains run light clients of each other and verify the other's consensus directly. PoS-to-PoS only. The tightest model, also the most expensive."
          tone="good"
        />
      </div>

      <h2>3. Postmortem, where did $2.6B go</h2>
      <ul>
        <li>
          <strong>Ronin ($624M, 2022).</strong> 5-of-9 validator set. Attacker compromised
          five keys simultaneously.
        </li>
        <li>
          <strong>Wormhole ($321M, 2022).</strong> A signature verification path was
          temporarily disabled during an upgrade. Attacker minted wrapped ETH with empty
          signatures.
        </li>
        <li>
          <strong>Nomad ($190M, 2022).</strong> A Merkle root of zero was treated as
          "already processed". Anyone could push any message through. A crowd drained it.
        </li>
        <li>
          <strong>Multichain ($126M, 2023).</strong> Keys held by the CEO. The CEO
          disappeared, the assets followed.
        </li>
        <li>
          <strong>Harmony Horizon ($100M, 2022).</strong> 2-of-5 multisig. Two keys
          compromised.
        </li>
      </ul>

      <p>
        The common thread is that "who attests" was concentrated in one or a few keys.
        The bridge's safety assumption is "this N do not collude", and the code does not
        matter once that breaks.
      </p>

      <h2>4. Bridges live on Sui</h2>

      <h3>Wormhole NTT</h3>
      <p>
        The first message bridge to reach Sui. Nineteen Guardians sign messages with a
        13-of-19 threshold. Beyond classic wrapped tokens, Wormhole now offers Native
        Token Transfer (NTT), letting an issuer register burn-and-mint flow. Sui native
        USDC essentially follows this pattern.
      </p>

      <h3>IBC via Polymer or Composable</h3>
      <p>
        Cosmos's IBC reaches Sui via two paths. Composable's Sui-Polkadot light client and
        Polymer-style IBC hubs. IBC verifies the source chain's consensus directly via a
        light client, so no bridge-specific validator set is trusted. PoS-to-PoS only.
      </p>

      <h3>CCTP (Circle)</h3>
      <p>
        USDC-only. Burn-and-mint, so no asset is "locked" anywhere. Circle's attestation
        service signs each message. The trust assumption collapses into "Circle is honest",
        which you already accept by using USDC.
      </p>

      <h3>LayerZero v2</h3>
      <p>
        Integrated with Sui in late 2024. Users pick the Oracle and Relayer per message.
        An attacker must compromise both. The split is only meaningful if the two are
        actually operated by different parties.
      </p>

      <h2>5. Sui Bridge (Mysten official)</h2>
      <p>
        In 2024 Mysten Labs and the Sui Foundation shipped "Sui Bridge". The validator set
        is the Sui mainnet validator set. There is no separate key set. Sui validators
        sign bridge messages with the same keys they use to sign blocks.
      </p>

      <CodeBlock
        lang="move"
        filename="conceptual"
        code={`module bridge::message {
    /// A message coming into Sui
    public struct InboundMessage has copy, drop, store {
        source_chain: u8,        // 1 = Ethereum, …
        nonce: u64,
        sender: vector<u8>,      // source-chain address
        recipient: address,      // Sui address
        token_id: u8,
        amount: u64,
    }

    public fun consume(
        msg: InboundMessage,
        // 2f+1 worth of Sui validator signatures
        sigs: vector<BridgeSignature>,
        committee: &BridgeCommittee,
    ): Coin<BridgedToken> {
        committee::verify(committee, &msg, &sigs);
        // … mint new coin …
    }
}`}
      />

      <p>
        The threat model collapses into Sui's own. "If Sui can reach consensus, the
        bridge is safe." The catch is that the other chain's safety remains its own
        problem. ETH locked on Ethereum is only as safe as the Ethereum contract holding
        it.
      </p>

      <h2>6. Intent-based "bridges without bridges"</h2>
      <p>
        The trend of the last two years has shifted away from message bridges and toward
        <strong> intents plus solvers</strong>. The user signs an intent ("I want to pay
        100 USDC here and receive 100 USDC there"). A solver network fills both sides
        simultaneously. The asset does not actually cross. The solver's two inventories
        rebalance.
      </p>

      <p>
        Across, CowSwap's CoW Bridge, deBridge work this way, and on Sui 7K and Aftermath
        Bridge follow the same pattern. UX is "seconds, no wrapped token". Safety
        depends on the atomic-or-revert guarantee in the solver's settlement step.
      </p>

      <Callout variant="key" locale="en">
        The future of bridges is "the bridge gets invisible". Message layers still settle
        in the background, but users stop having to know which wrapped token they got.
      </Callout>

      <h2>7. What a user should check</h2>
      <ul>
        <li>
          <strong>Native or wrapped?</strong> Wrapped means you inherit the bridge's
          safety assumption.
        </li>
        <li>
          <strong>Size and decentralization of the attesting set.</strong> 5-of-9 within
          one company is not a multisig.
        </li>
        <li>
          <strong>Recent audits and incentive alignment.</strong> Does the operator lose
          money in the same way you do if it fails?
        </li>
        <li>
          <strong>Recovery mechanism.</strong> Insurance pool, validator slashing,
          issuer guarantee? Pick a bridge that has one.
        </li>
      </ul>

      <Callout variant="good" locale="en" title="Recap">
        Bridging is, at heart, outsourced trust. External validator sets, optimistic
        challengers, ZK proofs, and native light clients are the rungs of decreasing
        trust. Sui accepts CCTP for USDC, Wormhole NTT, the Mysten-built Sui Bridge (Sui's
        own validator set), LayerZero, and IBC, and the broader trend points at
        solver-based intents. Always check "native or wrapped" first.
      </Callout>
    </PageShell>
  );
}

function Card({
  title,
  desc,
  tone,
}: {
  title: string;
  desc: string;
  tone: "warn" | "good";
}) {
  const cls = tone === "warn"
    ? "border-warn-border bg-warn-bg text-warn"
    : "border-good-border bg-good-bg text-good";
  return (
    <div className={"rounded-xl border p-4 " + cls.split(" ").slice(0, 2).join(" ")}>
      <div className={"text-xs font-mono uppercase tracking-wider mb-1 " + cls.split(" ")[2]}>
        {title}
      </div>
      <p className="text-sm text-inkSoft leading-relaxed">{desc}</p>
    </div>
  );
}
