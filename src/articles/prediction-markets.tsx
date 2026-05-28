import { PageShell } from "@/components/page-shell";
import { CodeBlock } from "@/components/code-block";
import { Callout } from "@/components/callout";
import { Chip } from "@/components/chip";
import type { Locale } from "@/i18n/locale";

const slug = "/prediction-markets";

export function PredictionMarketsArticle({ locale }: { locale: Locale }) {
  if (locale === "ko") {
    return (
      <PageShell
        locale="ko"
        slug={slug}
        kicker="08화, DeFi"
        title="Sui로 만드는 예측 시장"
        reading="10분"
        intro={
          <>
            예측 시장은 Sui의 프리미티브를 시험하기에 딱 좋은 소재입니다. 누구나 입금할 수
            있는 공유 풀이 필요하고, 오라클 기준으로 결정론적으로 정산이 되어야 하고,
            사용자별 상태(내 포지션)와 전역 상태(풀 자체)가 깔끔하게 분리되어야 합니다.
            이 챕터는 최소한의 parimutuel 시장을 만들어 보면서 Sui가 어떤 설계 선택을
            강제하는지 짚어 봅니다.
          </>
        }
      >
        <h2>1. 시장의 모양</h2>
        <p>
          이항 시장입니다. <em>YES</em>와 <em>NO</em>. 컷오프 시각까지 누구나 양쪽에 USDC를
          넣습니다. 결과가 정해지면 이긴 쪽이 전체 판돈을 비율로 나눠 가져갑니다. 프로토콜은
          소액 수수료를 떼서 트레저리로 흘려보냅니다.
        </p>

        <CodeBlock
          lang="move"
          filename="sources/market.move"
          code={`module predict::market {
    use sui::balance::{Self, Balance};
    use sui::clock::{Self, Clock};
    use sui::coin::{Self, Coin};
    use sui::object::{Self, UID};
    use sui::sui::SUI;
    use sui::transfer;
    use sui::tx_context::TxContext;
    use std::option::{Self, Option};

    const FEE_BPS: u64 = 100;       // 1 %
    const ECutoffPassed: u64 = 1;
    const ENotResolved: u64 = 2;
    const ENotWinner: u64 = 3;
    const ENoStake: u64 = 4;

    public struct Market<phantom T> has key {
        id: UID,
        cutoff_ms: u64,
        yes_pool: Balance<T>,
        no_pool:  Balance<T>,
        outcome:  Option<bool>,
        fees:     Balance<T>,
    }

    public struct Position<phantom T> has key, store {
        id: UID,
        market: ID,
        side: bool,
        stake: u64,
    }
}`}
        />

        <Callout variant="key" locale="ko">
          <Chip mono>Market</Chip>은 <Chip mono>has key</Chip>만 가지고 있고{" "}
          <Chip mono>store</Chip>는 없습니다. 일부러입니다. 이 객체가 프로토콜 밖으로
          나가면 안 되거든요. 오로지 이 모듈만 옮기고, freeze 하고, share 할 수 있습니다.
          만들 때 share 하고 그 뒤로는 고정 주소에 머무릅니다.
        </Callout>

        <h2>2. 시장 생성</h2>
        <p>
          market을 공유로 만듭니다. 누구나 베팅할 수 있게요. 만든 사람은 시장을 정산할 때
          쓸 <Chip mono>AdminCap</Chip>을 받습니다. 이 cap은 소유 객체라서 들고 있는 사람만
          움직일 수 있습니다.
        </p>

        <CodeBlock
          lang="move"
          code={`public struct AdminCap has key, store {
    id: UID,
    market: ID,
}

public fun create<T>(cutoff_ms: u64, ctx: &mut TxContext): AdminCap {
    let mut m = Market<T> {
        id: object::new(ctx),
        cutoff_ms,
        yes_pool: balance::zero(),
        no_pool:  balance::zero(),
        outcome:  option::none(),
        fees:     balance::zero(),
    };
    let market_id = object::id(&m);
    transfer::share_object(m);
    AdminCap { id: object::new(ctx), market: market_id }
}`}
        />

        <h2>3. 베팅</h2>
        <p>
          두 가지를 강제합니다. 컷오프가 지나지 않았어야 하고(<code>Clock</code>을 읽어서),
          실제로 존재하는 쪽에 베팅해야 합니다. <code>Market</code>이 공유이기 때문에 이
          트랜잭션은 Mysticeti를 거칩니다. 베팅은 글로벌 순서가 필요한 행위니까 자연스러운
          귀결입니다.
        </p>

        <CodeBlock
          lang="move"
          code={`public fun bet<T>(
    m: &mut Market<T>,
    side: bool,
    payment: Coin<T>,
    clock: &Clock,
    ctx: &mut TxContext,
): Position<T> {
    assert!(clock::timestamp_ms(clock) < m.cutoff_ms, ECutoffPassed);

    let stake = coin::value(&payment);
    let pool = if (side) &mut m.yes_pool else &mut m.no_pool;
    balance::join(pool, coin::into_balance(payment));

    Position {
        id: object::new(ctx),
        market: object::id(m),
        side,
        stake,
    }
}`}
        />

        <p>
          <Chip mono>&amp;Clock</Chip>을 받습니다. Sui의 clock은 주소{" "}
          <Chip mono>0x6</Chip>의 공유 객체로, 검증자들이 매 합의 라운드마다 갱신합니다.
          참조로만 받으세요. 값으로는 절대 받지 마세요(전송 불가능합니다).
        </p>

        <h2>4. 오라클에서 결과 가져오기</h2>
        <p>
          정산은 권한 있는 동작입니다. 시장을 발행한 admin이 cap을 들고{" "}
          <code>resolve</code>를 부릅니다. 실제 배포라면 admin은 신뢰 가능한 multisig이거나,
          온체인 오라클(Pyth, Switchboard, Supra)에서 읽어 오는 컨트랙트입니다. 정산의
          원자성은 양쪽 모두에서 같습니다. <code>outcome</code>이 Some이 되는 순간 판돈은
          얼어붙습니다.
        </p>

        <CodeBlock
          lang="move"
          code={`public fun resolve<T>(
    cap: &AdminCap,
    m: &mut Market<T>,
    outcome: bool,
    ctx: &mut TxContext,
) {
    assert!(cap.market == object::id(m), ENotResolved);
    let total = balance::value(&m.yes_pool) + balance::value(&m.no_pool);
    let fee = total * FEE_BPS / 10_000;

    // 이긴 쪽이 아니라 진 쪽에서 수수료를 뗀다
    let losing = if (outcome) &mut m.no_pool else &mut m.yes_pool;
    balance::join(&mut m.fees, balance::split(losing, fee));

    m.outcome = option::some(outcome);
}`}
        />

        <h2>5. 청구</h2>
        <p>
          정산 후, 승자는 자기 <code>Position</code>을 분해하고 진 쪽 풀에서 비율만큼,
          그리고 자기 stake를 가져옵니다. 그 과정에서 포지션이 파괴되니, 스토리지 환급이
          가스 코인으로 흘러 들어옵니다.
        </p>

        <CodeBlock
          lang="move"
          code={`public fun claim<T>(
    m: &mut Market<T>,
    p: Position<T>,
    ctx: &mut TxContext,
): Coin<T> {
    let outcome = *option::borrow(&m.outcome);   // 정산 전이면 abort
    let Position { id, market, side, stake } = p;
    assert!(market == object::id(m), ENotResolved);
    assert!(side == outcome, ENotWinner);

    let (winning_pool, losing_pool) = if (outcome) {
        (&mut m.yes_pool, &mut m.no_pool)
    } else {
        (&mut m.no_pool, &mut m.yes_pool)
    };

    let winning_total = balance::value(winning_pool) + stake;
    let losing_total  = balance::value(losing_pool);
    let payout = stake + (stake * losing_total / winning_total);

    object::delete(id);
    coin::from_balance(balance::split(winning_pool, payout), ctx)
}`}
        />

        <Callout variant="warn" locale="ko">
          위 산술은 반올림 잔돈을 풀에 떨굽니다. 관례적으로는 그렇게 하지만, 실제 배포에서는
          마지막 청구자가 dust까지 가져가도록 진 쪽 몫을 회계해 두는 식으로 처리합니다.
          Move의 정수 산술은 float로 회피할 수 있는 옵션을 주지 않으니까요.
        </Callout>

        <h2>6. TWAP 정산 시장</h2>
        <p>
          어떤 가격에 정산되는 시장(‘2026년 6월 1일에 SUI가 $5 위에서 마감할까?’)을 만들고
          싶다면, 가장 깔끔한 방법은 DeepBook v3 풀이나 Pyth 피드가 노출하는 TWAP 누산기를
          읽는 것입니다. resolve가 경계 timestamp에서의 누적 관측치를 두 번 읽어 나누면
          끝납니다. 신뢰할 만한 keeper가 답을 push 해 줄 필요가 없습니다.
        </p>

        <CodeBlock
          lang="move"
          code={`public fun resolve_twap<T>(
    m: &mut Market<T>,
    pool: &deepbook::pool::Pool<SUI, USDC>,
    threshold: u64,
    start_ms: u64,
    end_ms: u64,
    clock: &Clock,
    _ctx: &mut TxContext,
) {
    assert!(clock::timestamp_ms(clock) >= end_ms, ENotResolved);
    let twap = deepbook::pool::twap(pool, start_ms, end_ms);
    m.outcome = option::some(twap >= threshold);
}`}
        />

        <h2>7. 왜 Sui가 이 용도에 잘 어울리나</h2>
        <ul>
          <li>
            <strong>공유 Market, 소유 Position</strong>. 다중 쓰기 상태는 풀뿐입니다. 사용자
            베팅은 사용자별 객체라서 런타임이 분산해 처리할 수 있습니다.
          </li>
          <li>
            <strong>재진입 없음.</strong> 시장은 외부 호출을 하지 않습니다.{" "}
            <Chip mono>Coin&lt;T&gt;</Chip>를 받고, 풀을 갱신하고, <Chip mono>Position</Chip>을
            돌려줍니다. 오케스트레이션은 지갑의 PTB에 있습니다.
          </li>
          <li>
            <strong>시간이 공유 객체.</strong> 채굴자 타임스탬프 장난도, 외부 타임스탬프 서비스도
            필요 없습니다.
          </li>
          <li>
            <strong>청구 시점의 스토리지 환급.</strong> 포지션 정리는 실제로 돈을 줍니다.
            오래된 시장을 정리할 동기가 생깁니다.
          </li>
        </ul>

        <Callout variant="good" locale="ko" title="요약">
          Sui의 parimutuel 예측 시장은 Move로 약 80줄. 공유 Market, 소유 Position, 정산용
          AdminCap, 타임스탬프를 위한 Clock 참조. 지갑 쪽 PTB는 결과 확정 후 bet → claim을
          원자적으로 묶어 부릅니다.
        </Callout>
      </PageShell>
    );
  }

  return (
    <PageShell
      locale="en"
      slug={slug}
      kicker="Chapter 08, DeFi"
      title="Prediction markets on Sui"
      reading="10 min"
      intro={
        <>
          A prediction market is a great probe for Sui's primitives. It needs a shared
          pool that everyone can deposit into, deterministic settlement against an oracle,
          and a clean separation between per-user state (your position) and global state
          (the pool itself). This chapter builds a minimal parimutuel market and points at
          the design choices Sui forces on you.
        </>
      }
    >
      <h2>1. The market shape</h2>
      <p>
        Two-outcome binary market: <em>YES</em> or <em>NO</em>. Anyone can deposit USDC on
        either side until the cutoff time. After resolution, the winning side splits the
        entire pot pro-rata. The protocol takes a small fee that flows to a treasury.
      </p>

      <CodeBlock
        lang="move"
        filename="sources/market.move"
        code={`module predict::market {
    use sui::balance::{Self, Balance};
    use sui::clock::{Self, Clock};
    use sui::coin::{Self, Coin};
    use sui::object::{Self, UID};
    use sui::sui::SUI;
    use sui::transfer;
    use sui::tx_context::TxContext;
    use std::option::{Self, Option};

    const FEE_BPS: u64 = 100;       // 1 %
    const ECutoffPassed: u64 = 1;
    const ENotResolved: u64 = 2;
    const ENotWinner: u64 = 3;
    const ENoStake: u64 = 4;

    public struct Market<phantom T> has key {
        id: UID,
        cutoff_ms: u64,
        yes_pool: Balance<T>,
        no_pool:  Balance<T>,
        outcome:  Option<bool>,
        fees:     Balance<T>,
    }

    public struct Position<phantom T> has key, store {
        id: UID,
        market: ID,
        side: bool,
        stake: u64,
    }
}`}
      />

      <Callout variant="key" locale="en">
        The <Chip mono>Market</Chip> is declared <Chip mono>has key</Chip> only, without
        <Chip mono> store</Chip>, because we never want it to leave the protocol. Only
        this module can transfer it, freeze it, or share it. We share it on creation, and
        from then on it lives at a fixed address.
      </Callout>

      <h2>2. Creating a market</h2>
      <p>
        The market goes shared so anyone can place bets. The creator gets back an
        <Chip mono>AdminCap</Chip> they need to resolve it. The cap is owned, not shared,
        so only its holder can move it.
      </p>

      <CodeBlock
        lang="move"
        code={`public struct AdminCap has key, store {
    id: UID,
    market: ID,
}

public fun create<T>(cutoff_ms: u64, ctx: &mut TxContext): AdminCap {
    let mut m = Market<T> {
        id: object::new(ctx),
        cutoff_ms,
        yes_pool: balance::zero(),
        no_pool:  balance::zero(),
        outcome:  option::none(),
        fees:     balance::zero(),
    };
    let market_id = object::id(&m);
    transfer::share_object(m);
    AdminCap { id: object::new(ctx), market: market_id }
}`}
      />

      <h2>3. Placing a bet</h2>
      <p>
        Two things to enforce. The cutoff has not passed (read the <code>Clock</code>),
        and the bet is on a real side. Because <code>Market</code> is shared, this
        transaction goes through Mysticeti, which is correct. Bets need a global ordering
        for timestamping.
      </p>

      <CodeBlock
        lang="move"
        code={`public fun bet<T>(
    m: &mut Market<T>,
    side: bool,
    payment: Coin<T>,
    clock: &Clock,
    ctx: &mut TxContext,
): Position<T> {
    assert!(clock::timestamp_ms(clock) < m.cutoff_ms, ECutoffPassed);

    let stake = coin::value(&payment);
    let pool = if (side) &mut m.yes_pool else &mut m.no_pool;
    balance::join(pool, coin::into_balance(payment));

    Position {
        id: object::new(ctx),
        market: object::id(m),
        side,
        stake,
    }
}`}
      />

      <p>
        Notice the <Chip mono>&amp;Clock</Chip>. Sui's clock is a shared object (address
        <Chip mono> 0x6</Chip>) that validators update every consensus round. Pass it by
        reference. Never by value. It is non-transferable by design.
      </p>

      <h2>4. Resolving from an oracle</h2>
      <p>
        Resolution is a privileged action. The admin who minted the market calls{" "}
        <code>resolve</code> with the cap. In a real deployment, the admin is either a
        multisig of trusted resolvers or a contract that reads from an on-chain oracle
        (Pyth, Switchboard, Supra). Settlement atomicity is the same either way. Once
        <code> outcome</code> is Some, the pots are frozen.
      </p>

      <CodeBlock
        lang="move"
        code={`public fun resolve<T>(
    cap: &AdminCap,
    m: &mut Market<T>,
    outcome: bool,
    ctx: &mut TxContext,
) {
    assert!(cap.market == object::id(m), ENotResolved);
    let total = balance::value(&m.yes_pool) + balance::value(&m.no_pool);
    let fee = total * FEE_BPS / 10_000;

    // pull fee off the losing side
    let losing = if (outcome) &mut m.no_pool else &mut m.yes_pool;
    balance::join(&mut m.fees, balance::split(losing, fee));

    m.outcome = option::some(outcome);
}`}
      />

      <h2>5. Claiming winnings</h2>
      <p>
        After resolution, winners destructure their <code>Position</code> and take their
        pro-rata share of the losing pool plus their own stake. The position is destroyed
        in the process, and the gas rebate flows back to the gas coin.
      </p>

      <CodeBlock
        lang="move"
        code={`public fun claim<T>(
    m: &mut Market<T>,
    p: Position<T>,
    ctx: &mut TxContext,
): Coin<T> {
    let outcome = *option::borrow(&m.outcome);   // aborts if not resolved
    let Position { id, market, side, stake } = p;
    assert!(market == object::id(m), ENotResolved);
    assert!(side == outcome, ENotWinner);

    let (winning_pool, losing_pool) = if (outcome) {
        (&mut m.yes_pool, &mut m.no_pool)
    } else {
        (&mut m.no_pool, &mut m.yes_pool)
    };

    let winning_total = balance::value(winning_pool) + stake;
    let losing_total  = balance::value(losing_pool);
    let payout = stake + (stake * losing_total / winning_total);

    object::delete(id);
    coin::from_balance(balance::split(winning_pool, payout), ctx)
}`}
      />

      <Callout variant="warn" locale="en">
        The arithmetic above abandons rounding errors to the pool, which is the
        conventional thing to do. In production you would account for the loser's share so
        the last claimant gets the dust. Move's integer math does not let you sidestep
        the issue with floats.
      </Callout>

      <h2>6. TWAP-resolved markets</h2>
      <p>
        For markets that settle to a price ("will SUI close above $5 on June 1, 2026?"),
        the cleanest pattern is to read a TWAP accumulator exposed by DeepBook v3 pools or
        by a Pyth feed. The resolve function reads the cumulative observation at the
        boundary timestamps and divides. No trusted keeper needs to push the answer in.
      </p>

      <CodeBlock
        lang="move"
        code={`public fun resolve_twap<T>(
    m: &mut Market<T>,
    pool: &deepbook::pool::Pool<SUI, USDC>,
    threshold: u64,
    start_ms: u64,
    end_ms: u64,
    clock: &Clock,
    _ctx: &mut TxContext,
) {
    assert!(clock::timestamp_ms(clock) >= end_ms, ENotResolved);
    let twap = deepbook::pool::twap(pool, start_ms, end_ms);
    m.outcome = option::some(twap >= threshold);
}`}
      />

      <h2>7. Why Sui is a good substrate for this</h2>
      <ul>
        <li>
          <strong>Shared <code>Market</code>, owned <code>Position</code>.</strong> The
          only multi-writer state is the pool itself. Each user's bet is a per-user object
          the runtime can shard.
        </li>
        <li>
          <strong>No reentrancy.</strong> The market never calls out. It accepts a
          <Chip mono>Coin&lt;T&gt;</Chip>, mutates its pool, and returns a
          <Chip mono>Position</Chip>. The orchestration lives in the wallet's PTB.
        </li>
        <li>
          <strong>Time is a shared object.</strong> No miner timestamp shenanigans, no
          need for off-chain timestamping services.
        </li>
        <li>
          <strong>Storage rebate on claim.</strong> Cleaning up a position actually pays.
          That incentivizes users to wind down old markets.
        </li>
      </ul>

      <Callout variant="good" locale="en" title="Recap">
        A parimutuel prediction market on Sui is about 80 lines of Move. A shared Market,
        owned Positions, an AdminCap for resolution, and a Clock reference for
        timestamping. The PTB on the wallet side calls bet then claim atomically once
        outcomes are known.
      </Callout>
    </PageShell>
  );
}
