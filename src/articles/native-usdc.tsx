import { PageShell } from "@/components/page-shell";
import { CodeBlock } from "@/components/code-block";
import { Callout } from "@/components/callout";
import { Chip } from "@/components/chip";
import { CctpFlow } from "@/components/diagram/cctp-flow";
import type { Locale } from "@/i18n/locale";

const slug = "/native-usdc";

export function NativeUsdcArticle({ locale }: { locale: Locale }) {
  if (locale === "ko") {
    return (
      <PageShell
        locale="ko"
        slug={slug}
        kicker="DeFi 메커니즘"
        title="Sui Native USDC와 스테이블코인"
        reading="11분"
        intro={
          <>
            2024년 9월부터 Sui에 ‘진짜’ USDC가 있습니다. 브리지된 wrapped 토큰이 아니라
            Circle이 직접 발행하는 native USDC죠. 같은 USDC가 어떻게 여러 체인에 동시에
            존재하면서 동시에 1:1로 유지되는지, 그리고 다른 스테이블코인 모델(USDT, DAI,
            FRAX)과 무엇이 다른지 짚어 봅니다.
          </>
        }
      >
        <h2>1. ‘native’의 의미</h2>
        <p>
          많은 체인에서 USDC를 봤다면, 절반쯤은 wrapped(어떤 브리지에 갇혀 있는 토큰)였을
          가능성이 큽니다. 진짜 native USDC는 Circle이 그 체인의 컨트랙트에서 직접 발행하고,
          1 USDC를 들고 가면 Circle이 1 달러로 상환해 줍니다. 브리지가 중간에 끼지 않습니다.
        </p>
        <p>
          Sui에서 native USDC는 발행 권한이 있는 <Chip mono>TreasuryCap</Chip>을 Circle이
          소유한 멀티시그가 들고 있는 형태로 존재합니다. Circle이 발행하고 소각합니다.
        </p>

        <CodeBlock
          lang="move"
          filename="개념도"
          code={`module circle::usdc {
    use sui::coin::{Self, TreasuryCap};

    // 발행자만 가질 수 있는 cap
    public struct USDC has drop {}   // one-time witness

    fun init(witness: USDC, ctx: &mut TxContext) {
        let (treasury, metadata) = coin::create_currency(
            witness, 6, b"USDC", b"USD Coin",
            b"Native Sui USDC issued by Circle",
            option::some(URL), ctx,
        );
        transfer::public_freeze_object(metadata);
        // TreasuryCap을 Circle 운영 멀티시그로 전송
        transfer::public_transfer(treasury, @circle_admin);
    }
}`}
        />

        <h2>2. CCTP: 발행과 소각으로 다리를 놓는다</h2>

        <CctpFlow locale="ko" />

        <p>
          Circle의 Cross-Chain Transfer Protocol(CCTP)는 USDC를 옮기는 표준 방법입니다.
          이름과 달리 ‘브리지’가 아닙니다. 작동 원리는 더 단순합니다.
        </p>

        <ol>
          <li>출발 체인에서 사용자의 USDC를 <strong>소각</strong>합니다.</li>
          <li>Circle의 Attestation Service가 그 소각을 보고 도착 체인에서 쓸 수 있는 증명을 서명해 줍니다.</li>
          <li>도착 체인에서 증명을 들고 가면, 같은 양만큼 <strong>발행</strong>됩니다.</li>
        </ol>

        <p>
          브리지처럼 자산을 lock하지 않습니다. 양쪽 모두에서 진짜 USDC고, 어느 한 쪽이
          공격당해도 다른 체인의 USDC는 영향을 받지 않습니다.
        </p>

        <CodeBlock
          lang="typescript"
          filename="cctp-from-ethereum.ts"
          code={`// 1. 이더리움에서 burn
const burnTx = await ethereumUsdc.connect(user).transfer(MESSENGER, amount);
const messageHash = receipt.events.MessageSent.args.message;

// 2. Circle attestation 받기
const { attestation } = await fetch(
  \`https://iris-api.circle.com/attestations/\${messageHash}\`,
).then(r => r.json());

// 3. Sui에서 mint
const tx = new Transaction();
const usdcCoin = tx.moveCall({
  target: "0xcctp::message_transmitter::receive_message",
  arguments: [
    tx.object(TRANSMITTER),
    tx.pure(message),
    tx.pure(attestation),
  ],
});
tx.transferObjects([usdcCoin], tx.pure.address(USER));`}
        />

        <h2>3. Sui에서의 USDC 객체</h2>
        <p>
          Sui에서 1 USDC는 <Chip mono>Coin&lt;circle::usdc::USDC&gt;</Chip> 타입의
          객체입니다. 일반 SUI 코인과 똑같이 다룹니다. 분할, 병합, 전송, 다른 컨트랙트에
          입금. 다른 EVM 체인의 ERC-20과 달리 ‘잔고’가 아니라 <em>객체</em>라는 점이
          핵심입니다. 두 사용자가 동시에 다른 USDC 객체를 옮기면 합의를 거치지 않고
          빠른 경로로 갑니다.
        </p>

        <Callout variant="key" locale="ko">
          ERC-20에서 ‘유저 A가 B에게 송금’과 ‘유저 C가 D에게 송금’은 같은 컨트랙트 스토리지
          슬롯을 두드리니 서로를 기다립니다. Sui Coin은 객체 단위라서 서로 다른 코인 객체를
          쓰면 완전히 병렬입니다.
        </Callout>

        <h2>4. 스테이블코인 설계의 네 가지 변종</h2>

        <div className="not-prose my-6 grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Variant
            name="법정 담보형"
            example="USDC, USDT, PYUSD"
            desc="발행자가 1 달러를 받고 1 USDC를 발행. 발행자가 망하면 끝. 신뢰가 가격이다."
            tone="accent"
          />
          <Variant
            name="과담보형"
            example="DAI (Maker), Sui의 mUSD"
            desc="ETH나 SUI 같은 자산을 1.5배 잠그고 1 달러를 빌리는 식. 가격이 떨어지면 청산."
            tone="purple"
          />
          <Variant
            name="알고리즘형"
            example="LUNA-UST (실패), FRAX (부분 알고리즘)"
            desc="시뇨리지 토큰의 가격 메커니즘으로 페그를 유지. 디자인 공간이 가장 위험하다."
            tone="bad"
          />
          <Variant
            name="국채 담보형"
            example="USDY, FOBXX, BUIDL"
            desc="미국 단기 국채를 토큰화. 페그를 유지하면서 이자도 분배한다. 규제 친화적."
            tone="good"
          />
        </div>

        <h2>5. Sui 위에서 활약 중인 스테이블코인들</h2>
        <ul>
          <li>
            <strong>USDC (Circle, native).</strong> 메인넷 점유율 1위. DeepBook의 quote 자산,
            DEX 유동성의 큰 비중.
          </li>
          <li>
            <strong>USDY (Ondo).</strong> 미국 단기 국채 담보, 이자 분배. Sui에서는 KYC를
            거친 사용자에게만 발행됩니다.
          </li>
          <li>
            <strong>BUIDL (BlackRock).</strong> 동일한 국채 담보 모델. Sui에 2025년 6월 상장.
          </li>
          <li>
            <strong>mUSD.</strong> Sui-native 과담보형 스테이블코인. SUI를 담보로 발행하는
            DAI식 시스템. Mysten의 ‘NPC’ 그룹이 인큐베이팅.
          </li>
          <li>
            <strong>AUSD (Agora).</strong> USDC 유사 모델. 기업 ‘private label’ 발행 지원.
          </li>
        </ul>

        <h2>6. 동결과 검열 가능성</h2>
        <p>
          Circle USDC는 의지가 있으면 특정 주소의 잔고를 동결할 수 있습니다. Sui에서는
          동결이 <em>객체 단위</em>로 가능합니다. Circle이 가진 운영 cap이 모듈의 deny-list에
          주소를 더하면, 그 주소가 가진 USDC 객체는 다음 트랜잭션에서 거절됩니다.
        </p>

        <CodeBlock
          lang="move"
          code={`module circle::usdc {
    public struct AdminCap has key, store { id: UID }
    public struct DenyList has key { id: UID, addrs: VecSet<address> }

    public fun add_to_deny(_: &AdminCap, list: &mut DenyList, who: address) {
        vec_set::insert(&mut list.addrs, who);
    }

    // 전송 시점에 deny-list를 체크
    public fun safe_transfer(coin: Coin<USDC>, to: address, list: &DenyList) {
        assert!(!vec_set::contains(&list.addrs, &to), EBlocked);
        transfer::public_transfer(coin, to);
    }
}`}
        />

        <Callout variant="warn" locale="ko">
          이 권한은 결국 발행자의 운영 정책에 달려 있습니다. Tornado Cash 제재 이후 OFAC
          관련 주소가 동결된 사례가 있고, ‘동결 가능 vs 자기 보관’의 트레이드오프는
          여전히 활발한 논의 주제입니다. native USDC는 ‘1 달러’의 신뢰성을 위해 이걸
          받아들이는 선택입니다.
        </Callout>

        <h2>7. dApp 통합 패턴</h2>
        <p>
          DeFi dApp이 USDC를 받을 때 코드는 이렇게 생깁니다. <code>Coin&lt;USDC&gt;</code>를
          파라미터로 받고, 잔고를 풀에 추가합니다. ERC-20의 <code>approve</code> + <code>transferFrom</code>{" "}
          2단계가 필요 없습니다.
        </p>

        <CodeBlock
          lang="move"
          code={`use sui::balance::{Self, Balance};
use sui::coin::{Self, Coin};

const USDC_TYPE: vector<u8> = b"…::usdc::USDC";

public fun deposit(pool: &mut Pool, payment: Coin<USDC>): Receipt {
    let amount = coin::value(&payment);
    balance::join(&mut pool.usdc, coin::into_balance(payment));
    Receipt { amount, depositor: ctx.sender() }
}`}
        />

        <Callout variant="good" locale="ko" title="요약">
          Sui native USDC는 Circle이 발행 cap을 들고 직접 mint/burn 하는 진짜 USDC입니다.
          CCTP는 ‘소각 후 다른 체인에서 발행’이라는 단순한 패턴으로 wrapped 자산 없이
          USDC를 옮깁니다. 객체 모델 덕에 다른 사용자의 USDC와 충돌 없이 병렬 처리됩니다.
          동결 가능성은 native 스테이블코인의 영구적인 트레이드오프입니다.
        </Callout>
      </PageShell>
    );
  }

  return (
    <PageShell
      locale="en"
      slug={slug}
      kicker="DeFi mechanics"
      title="Sui Native USDC and stablecoins"
      reading="11 min"
      intro={
        <>
          Since September 2024, Sui has had "real" USDC. Not a bridged wrapper, but native
          USDC issued by Circle directly. We walk through how the same USDC can exist on
          many chains while staying 1:1, and how other stablecoin designs (USDT, DAI,
          FRAX, treasury-backed) differ.
        </>
      }
    >
      <h2>1. What "native" means</h2>
      <p>
        On most chains, the USDC you have seen is half wrapped (a token sitting in a
        bridge). Native USDC is minted by Circle directly on that chain and redeemable
        for 1 dollar back at Circle. There is no bridge in the middle.
      </p>
      <p>
        On Sui, native USDC exists as a coin type whose <Chip mono>TreasuryCap</Chip> is
        held by a Circle-controlled multisig. Circle mints and burns it.
      </p>

      <CodeBlock
        lang="move"
        filename="conceptual"
        code={`module circle::usdc {
    use sui::coin::{Self, TreasuryCap};

    public struct USDC has drop {}   // one-time witness

    fun init(witness: USDC, ctx: &mut TxContext) {
        let (treasury, metadata) = coin::create_currency(
            witness, 6, b"USDC", b"USD Coin",
            b"Native Sui USDC issued by Circle",
            option::some(URL), ctx,
        );
        transfer::public_freeze_object(metadata);
        // TreasuryCap goes to Circle's operations multisig
        transfer::public_transfer(treasury, @circle_admin);
    }
}`}
      />

      <h2>2. CCTP, bridging by mint and burn</h2>

      <CctpFlow locale="en" />

      <p>
        Circle's Cross-Chain Transfer Protocol (CCTP) is the standard way to move USDC
        between chains. Despite the name, it is not a bridge. The mechanics are simpler.
      </p>

      <ol>
        <li>On the source chain, the user's USDC is <strong>burned</strong>.</li>
        <li>Circle's Attestation Service watches that burn and signs a proof.</li>
        <li>On the destination chain, the proof can be redeemed to <strong>mint</strong> the same amount.</li>
      </ol>

      <p>
        No asset is locked anywhere. Both sides hold real USDC, and a compromise on one
        chain does not poison the USDC on another.
      </p>

      <CodeBlock
        lang="typescript"
        filename="cctp-from-ethereum.ts"
        code={`// 1. Burn on Ethereum
const burnTx = await ethereumUsdc.connect(user).transfer(MESSENGER, amount);
const messageHash = receipt.events.MessageSent.args.message;

// 2. Fetch Circle attestation
const { attestation } = await fetch(
  \`https://iris-api.circle.com/attestations/\${messageHash}\`,
).then(r => r.json());

// 3. Mint on Sui
const tx = new Transaction();
const usdcCoin = tx.moveCall({
  target: "0xcctp::message_transmitter::receive_message",
  arguments: [
    tx.object(TRANSMITTER),
    tx.pure(message),
    tx.pure(attestation),
  ],
});
tx.transferObjects([usdcCoin], tx.pure.address(USER));`}
      />

      <h2>3. USDC as a Sui object</h2>
      <p>
        On Sui, 1 USDC is an object of type <Chip mono>Coin&lt;circle::usdc::USDC&gt;</Chip>.
        You handle it like any SUI coin. Split, merge, transfer, deposit. Unlike ERC-20
        on EVM chains, balance is not a per-user slot. It is an <em>object</em>. Two users
        moving different USDC objects at the same time never wait on each other.
      </p>

      <Callout variant="key" locale="en">
        With ERC-20, "A sends to B" and "C sends to D" hit the same contract storage
        slots, so they serialize. Sui Coin is object-level. Different coin objects mean
        full parallelism.
      </Callout>

      <h2>4. Four flavors of stablecoin design</h2>

      <div className="not-prose my-6 grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Variant
          name="Fiat-backed"
          example="USDC, USDT, PYUSD"
          desc="Issuer takes $1, mints 1 USDC. If the issuer fails, the peg fails. Trust is the price."
          tone="accent"
        />
        <Variant
          name="Over-collateralized"
          example="DAI (Maker), Sui's mUSD"
          desc="Lock $1.50 of ETH or SUI to borrow $1. Liquidations enforce the peg when collateral drops."
          tone="purple"
        />
        <Variant
          name="Algorithmic"
          example="LUNA-UST (failed), FRAX (partial)"
          desc="Seigniorage tokens hold the peg via supply mechanics. The riskiest corner of the design space."
          tone="bad"
        />
        <Variant
          name="Treasury-backed"
          example="USDY, FOBXX, BUIDL"
          desc="Tokenized US T-bills. The peg holds while paying yield. The regulator-friendly variant."
          tone="good"
        />
      </div>

      <h2>5. Stablecoins live on Sui today</h2>
      <ul>
        <li>
          <strong>USDC (Circle, native).</strong> Largest by mainnet share. DeepBook's
          default quote asset and a major chunk of DEX liquidity.
        </li>
        <li>
          <strong>USDY (Ondo).</strong> Tokenized T-bills with yield. KYC-gated on Sui.
        </li>
        <li>
          <strong>BUIDL (BlackRock).</strong> The same Treasury-backed model. Live on Sui
          since June 2025.
        </li>
        <li>
          <strong>mUSD.</strong> Sui-native over-collateralized stable. SUI as
          collateral, DAI-style mechanics. Incubated by Mysten's "NPC" group.
        </li>
        <li>
          <strong>AUSD (Agora).</strong> USDC-like model with corporate "private label"
          issuance.
        </li>
      </ul>

      <h2>6. Freezing and censorship</h2>
      <p>
        Circle USDC can freeze a specific address if it wants. On Sui that capability is
        <em> object-scoped</em>. A Circle-held cap can add an address to the module's
        deny-list, and that address's USDC objects will be rejected on the next transfer.
      </p>

      <CodeBlock
        lang="move"
        code={`module circle::usdc {
    public struct AdminCap has key, store { id: UID }
    public struct DenyList has key { id: UID, addrs: VecSet<address> }

    public fun add_to_deny(_: &AdminCap, list: &mut DenyList, who: address) {
        vec_set::insert(&mut list.addrs, who);
    }

    // check deny-list at transfer time
    public fun safe_transfer(coin: Coin<USDC>, to: address, list: &DenyList) {
        assert!(!vec_set::contains(&list.addrs, &to), EBlocked);
        transfer::public_transfer(coin, to);
    }
}`}
      />

      <Callout variant="warn" locale="en">
        That power is ultimately a policy decision of the issuer. OFAC-related addresses
        have been frozen post-Tornado Cash, and the "freezable vs self-custodial"
        tradeoff stays an active conversation. Native USDC accepts this in exchange for a
        real dollar peg.
      </Callout>

      <h2>7. Integration patterns</h2>
      <p>
        A DeFi dApp accepts USDC by taking a <code>Coin&lt;USDC&gt;</code> parameter and
        joining it into a pool balance. No ERC-20 <code>approve</code> +
        <code> transferFrom</code> dance.
      </p>

      <CodeBlock
        lang="move"
        code={`use sui::balance::{Self, Balance};
use sui::coin::{Self, Coin};

const USDC_TYPE: vector<u8> = b"…::usdc::USDC";

public fun deposit(pool: &mut Pool, payment: Coin<USDC>): Receipt {
    let amount = coin::value(&payment);
    balance::join(&mut pool.usdc, coin::into_balance(payment));
    Receipt { amount, depositor: ctx.sender() }
}`}
      />

      <Callout variant="good" locale="en" title="Recap">
        Sui native USDC is real USDC. Circle holds the TreasuryCap and mints or burns
        directly. CCTP moves USDC across chains by burning on one side and minting on
        the other, no wrapped asset in between. The object model means USDC trades in
        parallel without per-balance contention. Freezing is the permanent tradeoff of
        any native fiat-backed stable.
      </Callout>
    </PageShell>
  );
}

function Variant({
  name,
  example,
  desc,
  tone,
}: {
  name: string;
  example: string;
  desc: string;
  tone: "accent" | "purple" | "bad" | "good";
}) {
  const tones: Record<string, string> = {
    accent: "border-accent-border bg-accent-bg",
    purple: "border-purple-border bg-purple-bg",
    bad: "border-bad-border bg-bad-bg",
    good: "border-good-border bg-good-bg",
  };
  const text: Record<string, string> = {
    accent: "text-accent2",
    purple: "text-purple",
    bad: "text-bad",
    good: "text-good",
  };
  return (
    <div className={"rounded-xl border p-4 " + tones[tone]}>
      <div className={"text-xs font-mono uppercase tracking-wider mb-1 " + text[tone]}>
        {name}
      </div>
      <div className="text-sm font-mono text-muted mb-2">{example}</div>
      <p className="text-sm text-inkSoft leading-relaxed">{desc}</p>
    </div>
  );
}
