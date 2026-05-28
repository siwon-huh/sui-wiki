import { PageShell } from "@/components/page-shell";
import { CodeBlock } from "@/components/code-block";
import { Callout } from "@/components/callout";
import { Chip } from "@/components/chip";
import { OrderBook } from "@/components/diagram/order-book";
import type { Locale } from "@/i18n/locale";

const slug = "/deepbook";

export function DeepBookArticle({ locale }: { locale: Locale }) {
  if (locale === "ko") {
    return (
      <PageShell
        locale="ko"
        slug={slug}
        kicker="DeFi 메커니즘"
        title="DeepBook v3, 온체인 호가창"
        reading="12분"
        intro={
          <>
            다른 체인은 AMM(<code>x · y = k</code>)로 시작했고 지금도 그 위에서 굴러갑니다.
            Sui는 처음부터 진짜 중앙지정가 주문장(CLOB)을 온체인에 올리는 방향을 선택했죠.
            DeepBook v3가 그 결과물입니다. 이 챕터는 왜 Sui가 그게 가능한지, 그리고 어떤
            트레이드오프가 따라오는지를 짚습니다.
          </>
        }
      >
        <OrderBook locale="ko" />

        <h2>1. AMM과 호가창의 본질적인 차이</h2>
        <p>
          AMM은 ‘유동성 풀에 두 자산을 넣어 두면 가격이 비율로 정해진다’입니다. 한 트랜잭션이
          풀을 건드리면 즉시 새 가격이 산출되니, 풀 객체 하나만 잘 다루면 됩니다. 호가창은
          반대입니다. ‘제출된 주문이 가격대별로 줄을 서고, 매칭이 일어날 때만 거래가
          체결된다’. 주문 하나당 객체 하나가 필요하고, 매칭 한 번에 여러 주문을 동시에
          소비합니다.
        </p>
        <p>
          이더리움에서 CLOB를 시도한 시도들이 죽었던 이유는 단순합니다. 가스가 너무 비싸고
          처리량이 너무 작아서요. 주문 하나당 가스 수만 단위, 매칭에는 그 몇 배가 듭니다.
          Sui는 같은 일이 다르게 굴러갑니다.
        </p>

        <h2>2. Sui가 CLOB을 가능하게 한 세 가지</h2>
        <ul>
          <li>
            <strong>스토리지 환급.</strong> 주문이 매칭돼서 사라질 때 99%가 돌아옵니다.
            ‘주문이 객체’라는 비용을 거의 상쇄합니다.
          </li>
          <li>
            <strong>병렬 실행.</strong> 서로 다른 풀(SUI/USDC, ETH/USDC)에 대한 트랜잭션은
            완전히 병렬입니다. 같은 풀이라도 서로 다른 가격대(tick)는 동적 필드로 흩어져
            있어서 충돌이 적습니다.
          </li>
          <li>
            <strong>저렴한 가스.</strong> 일반 트랜잭션이 0.001 SUI 수준에서 끝나니, 주문
            하나의 가스 비용이 사용자 부담이 되지 않습니다.
          </li>
        </ul>

        <h2>3. DeepBook v3의 객체 모델</h2>
        <p>
          한 페어(예: SUI/USDC)는 하나의 공유 <Chip mono>Pool&lt;Base, Quote&gt;</Chip>{" "}
          객체로 표현됩니다. 풀은 두 개의 가격 트리(매수 측 bids, 매도 측 asks)를 동적
          필드로 들고 있습니다. 각 tick은 그 가격대의 주문 큐를 들고 있는 작은 객체입니다.
        </p>

        <CodeBlock
          lang="move"
          filename="개념도"
          code={`public struct Pool<phantom Base, phantom Quote> has key {
    id: UID,
    tick_size: u64,
    lot_size: u64,
    base_balance:  Balance<Base>,
    quote_balance: Balance<Quote>,
    bids: BigVector<Tick>,   // 가격 내림차순
    asks: BigVector<Tick>,   // 가격 오름차순
    // 사용자 잔고는 별도 BalanceManager 객체에서 추적
}

public struct Tick has store {
    price: u64,
    orders: LinkedTable<OrderId, Order>,   // FIFO
    total_qty: u64,
}

public struct Order has store, copy, drop {
    owner: ID,                // BalanceManager.id
    qty: u64,
    timestamp_ms: u64,
}`}
        />

        <p>
          핵심 디자인 결정 두 가지입니다. 잔고를 풀이 아니라 <em>BalanceManager</em>라는
          사용자별 객체에서 관리한다는 것, 그리고 가격 트리에 일반 <code>vector</code>가
          아니라 <code>BigVector</code>(O(log n) 동적 필드 트리)를 쓴다는 것.
        </p>

        <Callout variant="key" locale="ko">
          가격 트리 노드가 일반 vector였다면, 어떤 가격대를 건드리는 트랜잭션은 무조건 전체
          vector를 잠그게 됩니다. 동적 필드 기반 BigVector는 가격대별로 분리된 객체 그래프를
          만들어 줘서, 서로 다른 가격대의 주문은 거의 충돌 없이 병렬 처리됩니다.
        </Callout>

        <h2>4. 주문 흐름</h2>
        <p>
          시장가 매수(taker buy)의 PTB는 이렇게 생겼습니다.
        </p>

        <CodeBlock
          lang="typescript"
          filename="market-buy.ts"
          code={`import { Transaction } from "@mysten/sui/transactions";

const tx = new Transaction();
tx.setSender(USER);

// BalanceManager에 USDC 입금 (한 번 해두면 됨)
tx.moveCall({
  target: "0xdeep::balance_manager::deposit",
  typeArguments: ["…::usdc::USDC"],
  arguments: [tx.object(BALANCE_MGR), tx.object(USDC_COIN)],
});

// 시장가 매수: 가격 상한 cap, 매수 수량
const [base, leftover] = tx.moveCall({
  target: "0xdeep::pool::place_market_order",
  typeArguments: [SUI_TYPE, USDC_TYPE],
  arguments: [
    tx.object(POOL),
    tx.object(BALANCE_MGR),
    tx.pure.u64(IS_BID = 1),
    tx.pure.u64(qty),
    tx.pure.u64(price_cap),
  ],
});

// 받은 base를 사용자에게 전송
tx.transferObjects([base], tx.pure.address(USER));`}
        />

        <p>
          시장가 매수는 매도 쪽(asks)을 가격 오름차순으로 훑으면서, 가격 상한과 잔여 수량이
          될 때까지 tick을 소비합니다. 매칭된 주문은 큐에서 빠지고, 완전히 비워진 tick은
          삭제됩니다(스토리지 환급이 들어옵니다).
        </p>

        <h2>5. 메이커와 테이커</h2>
        <p>
          DeepBook은 두 가지 주문 종류를 구분합니다.
        </p>
        <ul>
          <li>
            <strong>지정가 주문(maker order).</strong> 가격을 정해서 호가창에 줄을 세웁니다.
            매칭되지 않으면 객체로 살아남고, 사용자가 취소할 수 있습니다. 수수료가 더
            저렴(또는 리베이트)합니다.
          </li>
          <li>
            <strong>시장가 주문(taker order).</strong> 즉시 매칭됩니다. 매칭되지 않은 잔여
            수량은 보통 폐기되거나 IOC/FOK 정책으로 abort됩니다. 수수료가 더 비쌉니다.
          </li>
        </ul>

        <h2>6. 수수료와 토큰 인센티브</h2>
        <p>
          DeepBook은 SUI 또는 DEEP 토큰으로 수수료를 받습니다. DEEP을 쓰면 더 낮은
          수수료율이 적용됩니다. 그래서 활발한 마켓 메이커는 자기 BalanceManager에 DEEP을
          stake 해두고, 매칭마다 DEEP에서 자동 차감되게 합니다.
        </p>

        <p>
          수수료의 일부는 풀을 인덱싱해 주는 운영자(가격 데이터를 모아 사용자 UI에 흘려주는
          공공재 운영자)에게 돌아갑니다. 이게 DEEP 토큰 모델의 핵심 인센티브입니다.
        </p>

        <h2>7. 라우팅: AMM 위에 얹힌 호가창</h2>
        <p>
          Sui DEX 생태계의 라우터(Aftermath, Cetus, FlowX 등)는 AMM 풀과 DeepBook 호가창을
          섞어서 최적 경로를 찾습니다. PTB가 여러 거래소를 한 트랜잭션에 묶을 수 있다는
          Sui의 특성이 결정적입니다. 한 번의 서명으로
          AMM 풀에서 일부, 호가창에서 일부를 동시에 체결합니다.
        </p>

        <CodeBlock
          lang="typescript"
          filename="splitroute.ts"
          code={`const tx = new Transaction();
const [in1, in2] = tx.splitCoins(tx.gas, [60_000n, 40_000n]);

const out1 = tx.moveCall({ target: "0xdeep::pool::market_buy", arguments: [POOL, BM, in1, …] });
const out2 = tx.moveCall({ target: "0xcetus::pool::swap",     arguments: [CETUS_POOL, in2, …] });

const merged = tx.moveCall({
  target: "0x2::coin::join",
  typeArguments: [USDC],
  arguments: [out1, out2],
});
tx.transferObjects([merged], tx.pure.address(USER));`}
        />

        <h2>8. TWAP과 오라클 친화</h2>
        <p>
          DeepBook 풀은 누적 시간 가중 평균 가격(TWAP) 누산기를 노출합니다. 다른 컨트랙트
          (예측 시장, 청산 엔진, 옵션 결제)가 푸시 오라클 없이 풀의 가격을 직접 읽고, 두
          시점의 누적값을 차분해서 TWAP를 얻습니다.
        </p>

        <CodeBlock
          lang="move"
          code={`public fun twap<B, Q>(
    pool: &Pool<B, Q>,
    start_ms: u64,
    end_ms: u64,
): u64 {
    let s = read_obs(pool, start_ms);
    let e = read_obs(pool, end_ms);
    (e.cum_price - s.cum_price) / (end_ms - start_ms)
}`}
        />

        <h2>9. 한계</h2>
        <ul>
          <li>
            <strong>같은 풀을 동시에 두드리면 합의를 거친다.</strong> 풀이 공유 객체라
            Mysticeti 합의에 묶입니다. 같은 페어에 초당 수천 건이 몰리면 메인넷 처리량
            한계에 닿을 수 있습니다.
          </li>
          <li>
            <strong>오프체인 마켓 메이커가 여전히 필요.</strong> 가격을 채우는 일은 자동이
            아닙니다. 누군가 지정가 주문을 적극적으로 깔아 줘야 합니다. AMM은 이게 자동인
            대가로 LP가 IL을 입었죠. DeepBook은 그 비용을 마켓 메이커 운영비로 옮긴
            셈입니다.
          </li>
          <li>
            <strong>주문 취소도 트랜잭션.</strong> 메이커가 가격을 따라가려면 매번 취소하고
            다시 깔아야 합니다. 가스가 싸도 활성 메이커에게는 누적 비용이 있습니다.
          </li>
        </ul>

        <Callout variant="good" locale="ko" title="요약">
          DeepBook v3는 Sui의 객체 모델 + 환급 + 병렬성을 발판 삼아 진짜 CLOB을 온체인에
          올립니다. BalanceManager로 사용자 잔고를 분리하고, BigVector 동적 필드로 가격대를
          쪼개 병렬성을 보존하며, DEEP 토큰 수수료 모델로 인덱서를 인센티브화합니다. AMM의
          ‘공짜로 채워지는 가격’ 대가가 ‘마켓 메이커를 자력으로 운영해야 하는 부담’으로
          이동했습니다.
        </Callout>
      </PageShell>
    );
  }

  return (
    <PageShell
      locale="en"
      slug={slug}
      kicker="DeFi mechanics"
      title="DeepBook v3, the on-chain CLOB"
      reading="12 min"
      intro={
        <>
          Other chains started with AMMs (<code>x · y = k</code>) and never really left.
          Sui chose to put a real central limit order book on chain from day one. DeepBook
          v3 is that bet realized. This chapter explains why Sui can do this and what the
          tradeoffs are.
        </>
      }
    >
      <OrderBook locale="en" />

      <h2>1. AMM versus order book, the essential difference</h2>
      <p>
        An AMM is "drop two assets in a pool and the price comes out of the ratio". One
        transaction touches one pool object, the new price falls out immediately. An order
        book is the opposite. "Submitted orders queue at price levels, trades happen when
        matches arrive." Every order is its own object. A match consumes many at once.
      </p>
      <p>
        CLOB attempts on Ethereum mostly died for the obvious reason. Gas was too high
        and throughput too low. A single order took tens of thousands of gas, a match
        several times that. On Sui the same work costs differently.
      </p>

      <h2>2. Three things that make Sui's CLOB viable</h2>
      <ul>
        <li>
          <strong>Storage rebate.</strong> When an order matches and disappears, 99% of
          its storage cost comes back. That nearly cancels the cost of "every order is an
          object".
        </li>
        <li>
          <strong>Parallel execution.</strong> Transactions touching different pools
          (SUI/USDC, ETH/USDC) run fully in parallel. Even within a pool, different price
          ticks live in separate dynamic-field objects, so collisions are rare.
        </li>
        <li>
          <strong>Cheap gas.</strong> A typical transaction costs around 0.001 SUI. A
          single order's gas is not a user-facing concern.
        </li>
      </ul>

      <h2>3. DeepBook v3's object model</h2>
      <p>
        One pair (say SUI/USDC) is one shared <Chip mono>Pool&lt;Base, Quote&gt;</Chip>
        object. The pool holds two price trees as dynamic fields, bids on the buy side and
        asks on the sell side. Each tick is a small object holding that level's queue of
        orders.
      </p>

      <CodeBlock
        lang="move"
        filename="conceptual"
        code={`public struct Pool<phantom Base, phantom Quote> has key {
    id: UID,
    tick_size: u64,
    lot_size: u64,
    base_balance:  Balance<Base>,
    quote_balance: Balance<Quote>,
    bids: BigVector<Tick>,   // price descending
    asks: BigVector<Tick>,   // price ascending
    // per-user balances tracked in a separate BalanceManager object
}

public struct Tick has store {
    price: u64,
    orders: LinkedTable<OrderId, Order>,   // FIFO
    total_qty: u64,
}

public struct Order has store, copy, drop {
    owner: ID,                // BalanceManager.id
    qty: u64,
    timestamp_ms: u64,
}`}
      />

      <p>
        Two key design choices. Balances live in a per-user <em>BalanceManager</em> object
        rather than inside the pool, and the price tree uses a <code>BigVector</code>
        (an O(log n) dynamic-field tree) instead of a plain <code>vector</code>.
      </p>

      <Callout variant="key" locale="en">
        If the price tree were a plain vector, any transaction touching one price level
        would lock the entire vector. BigVector spreads the tree across an object graph
        keyed by price, so orders at different prices barely contend.
      </Callout>

      <h2>4. Order flow</h2>
      <p>A market buy (taker buy) PTB looks like this.</p>

      <CodeBlock
        lang="typescript"
        filename="market-buy.ts"
        code={`import { Transaction } from "@mysten/sui/transactions";

const tx = new Transaction();
tx.setSender(USER);

// Top up the BalanceManager once
tx.moveCall({
  target: "0xdeep::balance_manager::deposit",
  typeArguments: ["…::usdc::USDC"],
  arguments: [tx.object(BALANCE_MGR), tx.object(USDC_COIN)],
});

// Market buy: price cap and quantity
const [base, leftover] = tx.moveCall({
  target: "0xdeep::pool::place_market_order",
  typeArguments: [SUI_TYPE, USDC_TYPE],
  arguments: [
    tx.object(POOL),
    tx.object(BALANCE_MGR),
    tx.pure.u64(IS_BID = 1),
    tx.pure.u64(qty),
    tx.pure.u64(price_cap),
  ],
});

// Hand the base coin back to the user
tx.transferObjects([base], tx.pure.address(USER));`}
      />

      <p>
        The market buy walks the asks in ascending price, consuming ticks until the price
        cap or the remaining quantity runs out. Matched orders leave the queue, and ticks
        emptied completely are deleted, with the storage rebate flowing back.
      </p>

      <h2>5. Makers and takers</h2>
      <p>DeepBook distinguishes two order kinds.</p>
      <ul>
        <li>
          <strong>Limit order (maker).</strong> Sets a price and queues on the book. If
          not matched it survives as an object the user can cancel. Lower fee, sometimes a
          rebate.
        </li>
        <li>
          <strong>Market order (taker).</strong> Matches immediately. Unfilled remainder
          is usually discarded or aborts under IOC/FOK. Higher fee.
        </li>
      </ul>

      <h2>6. Fees and token incentives</h2>
      <p>
        DeepBook accepts fees in SUI or DEEP. Using DEEP gets a lower rate, so active
        market makers stake DEEP in their BalanceManager and have fees deducted from it on
        every match.
      </p>

      <p>
        A slice of fees goes to indexers that aggregate price data for user-facing UIs.
        That is the core incentive of the DEEP token model.
      </p>

      <h2>7. Routing, an order book stacked on AMMs</h2>
      <p>
        Sui DEX routers (Aftermath, Cetus, FlowX, others) mix AMM pools and DeepBook to
        find best execution. Sui's ability to put many venues in one PTB is decisive. A
        single signature can settle part on an AMM pool and part on the order book at the
        same time.
      </p>

      <CodeBlock
        lang="typescript"
        filename="splitroute.ts"
        code={`const tx = new Transaction();
const [in1, in2] = tx.splitCoins(tx.gas, [60_000n, 40_000n]);

const out1 = tx.moveCall({ target: "0xdeep::pool::market_buy", arguments: [POOL, BM, in1, …] });
const out2 = tx.moveCall({ target: "0xcetus::pool::swap",     arguments: [CETUS_POOL, in2, …] });

const merged = tx.moveCall({
  target: "0x2::coin::join",
  typeArguments: [USDC],
  arguments: [out1, out2],
});
tx.transferObjects([merged], tx.pure.address(USER));`}
      />

      <h2>8. TWAP and oracle friendliness</h2>
      <p>
        DeepBook pools expose a time-weighted average price accumulator. Other contracts
        (prediction markets, liquidation engines, options settlement) can read the pool's
        price directly without a push oracle. Take a difference of two snapshots, divide,
        done.
      </p>

      <CodeBlock
        lang="move"
        code={`public fun twap<B, Q>(
    pool: &Pool<B, Q>,
    start_ms: u64,
    end_ms: u64,
): u64 {
    let s = read_obs(pool, start_ms);
    let e = read_obs(pool, end_ms);
    (e.cum_price - s.cum_price) / (end_ms - start_ms)
}`}
      />

      <h2>9. Limits</h2>
      <ul>
        <li>
          <strong>Same pool, same consensus.</strong> The pool is shared, so transactions
          go through Mysticeti. A single pair hammered by thousands of TPS bumps into
          mainnet's throughput ceiling.
        </li>
        <li>
          <strong>Off-chain market makers still required.</strong> Filling the book is not
          automatic. Someone has to keep limit orders fresh. AMMs were "free" in that
          sense, but LPs paid in impermanent loss. DeepBook moves that cost to market
          maker operations.
        </li>
        <li>
          <strong>Cancels are transactions too.</strong> Makers chasing price re-cancel
          and re-place. Gas is cheap, but active making accumulates cost.
        </li>
      </ul>

      <Callout variant="good" locale="en" title="Recap">
        DeepBook v3 turns Sui's object model, storage rebate, and parallel execution into
        a real CLOB on chain. BalanceManagers split user accounting from the pool,
        BigVector spreads price levels across an object graph for parallelism, and the
        DEEP fee token funds indexer operations. The AMM's "price fills itself" property
        was traded for "market makers operate themselves".
      </Callout>
    </PageShell>
  );
}
