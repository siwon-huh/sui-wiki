import { PageShell } from "@/components/page-shell";
import { CodeBlock } from "@/components/code-block";
import { Callout } from "@/components/callout";
import { Chip } from "@/components/chip";
import { MevGame } from "@/components/diagram/mev-game";
import type { Locale } from "@/i18n/locale";

const slug = "/mev";

export function MevArticle({ locale }: { locale: Locale }) {
  if (locale === "ko") {
    return (
      <PageShell
        locale="ko"
        slug={slug}
        kicker="프론티어"
        title="Sui에서의 MEV"
        reading="13분"
        intro={
          <>
            MEV(Maximal Extractable Value)는 ‘트랜잭션 순서를 조작해 가져갈 수 있는 추가
            수익’입니다. 이더리움에서는 산업이 되었습니다. Sui에서는 어떤 모양일까요?
            객체 모델과 합의 구조 때문에 일부는 구조적으로 불가능하고, 일부는 여전히
            가능합니다. 이 챕터는 그 경계선을 그립니다.
          </>
        }
      >
        <MevGame locale="ko" />

        <h2>1. MEV의 세 가지 형태</h2>

        <ul>
          <li>
            <strong>Front-running.</strong> 피해자의 트랜잭션을 보고, 같은 방향으로 먼저
            실행해 가격을 띄운 뒤 피해자에게 비싸게 팔기.
          </li>
          <li>
            <strong>Back-running.</strong> 피해자가 가격을 움직인 직후, 그 반동을 노려
            반대 방향으로 들어가기. 보통 차익거래(arbitrage)의 형태.
          </li>
          <li>
            <strong>Sandwich.</strong> 둘을 결합. 피해자 앞에 사고, 피해자가 가격을
            띄우게 한 뒤, 뒤에서 팔기. 위 시뮬레이터가 보여주는 게 이것.
          </li>
        </ul>

        <h2>2. Sui가 구조적으로 막는 MEV</h2>

        <h3>(a) 빠른 경로의 면역성</h3>
        <p>
          입력이 모두 owned/immutable인 트랜잭션은 Mysticeti를 건너뜁니다. 검증자에게
          개별적으로 도달해 즉시 잠금되고, 2f+1 서명이 모이면 끝. 검증자가 ‘이 트랜잭션을
          내 다른 트랜잭션보다 뒤에 둘게’ 같은 재배치를 할 자리가 없습니다.
        </p>
        <p>
          즉, 지갑끼리의 전송, NFT 민팅(공유 객체 없는 경우), staking 위임 같은 트랜잭션은
          이론적으로 MEV 추출 대상이 아닙니다.
        </p>

        <Callout variant="key" locale="ko">
          이게 Sui가 EVM과 가장 다른 지점. 사용자가 보낸 ‘평범한 전송’은 멤풀에 둥둥
          떠 있다가 채굴자/빌더에게 보이는 게 아니라, 검증자에게 직접 가서 잠겨버립니다.
          빌더가 끼어들 ‘구멍’ 자체가 없습니다.
        </Callout>

        <h3>(b) Mempool이 없음</h3>
        <p>
          Sui에는 EVM처럼 전 세계가 볼 수 있는 mempool이 없습니다. 트랜잭션이 풀노드에서
          검증자로 직접 가고, 검증자는 자기가 본 트랜잭션만 압니다. ‘다른 트랜잭션을
          보고 빠르게 끼어들기’가 표준 인프라로 어렵습니다.
        </p>
        <p>
          기술적으로는 ‘검증자와 직접 연결된 frontrunning bot’이 가능하지만, 그건 검증자의
          명시적 협조가 필요하고 평판/슬래시 위험을 동반합니다.
        </p>

        <h2>3. Sui에 여전히 남아 있는 MEV</h2>

        <h3>(a) 공유 객체 순서 게임</h3>
        <p>
          DeepBook이나 AMM의 풀처럼 공유 객체를 건드리는 트랜잭션들은 Mysticeti가 순서를
          정합니다. 같은 라운드에 들어온 트랜잭션들의 상대적 순서가 어떻게 정해지는지가
          MEV 표면.
        </p>

        <ul>
          <li>리더 블록의 트랜잭션 순서는 리더 검증자가 결정.</li>
          <li>다음 라운드의 다른 검증자가 그 순서를 (대체로) 따라간다.</li>
          <li>2f+1 지지를 받으면 그 순서가 그대로 커밋.</li>
        </ul>

        <p>
          리더가 자기 봇의 트랜잭션을 피해자 앞뒤에 끼우면 위 시뮬레이터의 sandwich가
          그대로 일어납니다. 다른 검증자들이 그 순서를 reject할 ‘프로토콜적’ 동기가
          약합니다. (악의적 순서를 거부하는 규칙은 명시되어 있지 않음.)
        </p>

        <h3>(b) DeepBook 타이밍 게임</h3>
        <p>
          호가창 기반이라 ‘다음 tick으로 가격이 움직일 것’이 예측 가능. 마켓 메이커가
          자기 limit order를 끊임없이 갱신하면서 ‘피해자가 통과할 tick’의 직전에 자기
          주문을 깐다 → tick을 한 칸 더 위로 밀어 피해자에게 더 비싸게 판매. 이건 합의
          외부의 ‘오프체인 봇’이 할 수 있고, Sui의 구조도 이를 막진 못합니다.
        </p>

        <h3>(c) 청산(liquidation) MEV</h3>
        <p>
          담보가 임계 미만으로 떨어진 포지션은 누구나 청산할 수 있습니다. 청산 보너스가
          있으니 봇들이 경쟁. 누가 먼저 청산 트랜잭션을 검증자에게 보내느냐가 게임.
          이건 ‘back-running arbitrage’와 본질이 같음.
        </p>

        <h3>(d) Oracle update arbitrage</h3>
        <p>
          Pyth/Switchboard 같은 오라클이 가격을 갱신하면, 그 갱신을 ‘본 직후’ 자기 거래를
          넣어서 차익을 가져갈 수 있습니다. 합법적 시장 효율화이기도 하지만 MEV이기도
          한, 모호한 영역.
        </p>

        <h2>4. ‘봇’의 모양</h2>
        <p>
          이더리움처럼 mempool을 스니핑하는 봇은 Sui에서 일하지 않습니다. 대신 다음 패턴:
        </p>

        <ul>
          <li>
            <strong>풀노드 WebSocket 구독.</strong> 트랜잭션 효과(effect) 스트림을 받아
            가격 변동을 가장 빠르게 감지.
          </li>
          <li>
            <strong>풀 직접 폴링.</strong> DeepBook 풀의 상태를 50~200 ms 주기로 폴링,
            tick 변동에 반응.
          </li>
          <li>
            <strong>오라클 컨트랙트 직접 구독.</strong> Pyth 업데이트 이벤트가 보이면
            즉시 차익 트랜잭션 전송.
          </li>
        </ul>

        <p>
          이 모든 봇의 진입점은 ‘이벤트 발생을 빠르게 보기’이고, 그 뒤 ‘트랜잭션 한 건을
          빨리 보내기’입니다. 검증자에게 직접 도달하는 속도가 결정적.
        </p>

        <h2>5. Validator-extractable value</h2>
        <p>
          검증자가 자기 위치를 이용해 가져갈 수 있는 가치가 V로 정의됩니다.
        </p>

        <ul>
          <li>
            <strong>리더 자리.</strong> Mysticeti 리더는 자기 라운드의 트랜잭션 순서를
            결정. 자기 봇의 순서를 유리하게 배치 가능.
          </li>
          <li>
            <strong>네트워크 위치.</strong> 검증자는 트랜잭션 전체를 검증자 정족수로 받음.
            정해진 시간 안에 자기 봇이 ‘다른 검증자보다 빠르게’ 응답할 수 있음.
          </li>
        </ul>

        <p>
          이 V를 줄이려는 디자인이 ‘리더 회전’과 ‘ReputationScores’입니다. 리더가 너무
          자주 어떤 검증자로 가지 않게, 자주 누락되는 검증자는 리더 슬롯에서 떨어지게
          만듭니다.
        </p>

        <h2>6. 사용자가 자신을 지키는 법</h2>

        <ul>
          <li>
            <strong>스왑에 슬리피지 한도.</strong> DeepBook market order에 <Chip mono>price_cap</Chip>
            을 박으면 가격이 그 위로 가면 트랜잭션이 abort. 가장 직접적인 sandwich
            방어.
          </li>
          <li>
            <strong>큰 거래는 분할.</strong> 5000 SUI를 한 번에 사기보다 500 × 10번. 봇이
            노릴 가치가 줄어듦.
          </li>
          <li>
            <strong>TWAP 주문.</strong> 시간 가중 평균으로 분할. DeepBook v3는 자체
            TWAP 주문을 지원.
          </li>
          <li>
            <strong>RFQ 또는 인텐트 기반 라우터.</strong> 7K, Aftermath Bridge처럼 사용자
            의도를 받아 솔버가 atomic하게 채워 주는 모델. 솔버가 가격 보장 제공.
          </li>
        </ul>

        <h2>7. 앞으로</h2>

        <ul>
          <li>
            <strong>Encrypted mempool.</strong> 트랜잭션을 시간 잠금 암호로 검증자에게
            보내, 합의 후에야 해제. Sui SIP-49가 이 방향. 봇이 트랜잭션을 ‘미리 보고’
            반응할 수 없게.
          </li>
          <li>
            <strong>Fair ordering.</strong> Mysticeti에 ‘도착 시각 정렬’을 강제하는 확장.
            연구 진행 중.
          </li>
          <li>
            <strong>MEV-Share style auctions.</strong> 사용자가 자기 트랜잭션의 MEV를
            드러내고 그 가치의 일부를 돌려받는 인프라. Sui 메인넷에는 아직 없음.
          </li>
        </ul>

        <Callout variant="good" locale="ko" title="요약">
          Sui는 mempool이 없고 빠른 경로는 합의를 건너뛰기 때문에 ‘평범한 전송’의 MEV는
          구조적으로 0에 가깝습니다. 공유 객체 거래는 여전히 sandwich, back-running,
          청산 경쟁의 표면이 됩니다. 사용자는 슬리피지 한도, 분할, TWAP, 인텐트 라우터로
          자신을 지킬 수 있고, 프로토콜은 encrypted mempool과 fair ordering 방향으로
          가고 있습니다.
        </Callout>
      </PageShell>
    );
  }

  return (
    <PageShell
      locale="en"
      slug={slug}
      kicker="Frontier"
      title="MEV on Sui"
      reading="13 min"
      intro={
        <>
          MEV (Maximal Extractable Value) is value extracted by reordering or
          inserting transactions. It is an industry on Ethereum. On Sui, the
          object model and consensus structure make some forms structurally
          impossible and leave others fully alive. This chapter draws that line.
        </>
      }
    >
      <MevGame locale="en" />

      <h2>1. Three flavors of MEV</h2>

      <ul>
        <li>
          <strong>Front-running.</strong> See the victim's tx, place yours
          first in the same direction to move price, then make them buy at the
          worse price.
        </li>
        <li>
          <strong>Back-running.</strong> Right after the victim moves price,
          take the other side to capture the rebound. Often regular arbitrage.
        </li>
        <li>
          <strong>Sandwich.</strong> Both at once. Buy in front, let the victim
          inflate price, sell behind. The simulator above is exactly this.
        </li>
      </ul>

      <h2>2. What Sui structurally blocks</h2>

      <h3>(a) Fast-path immunity</h3>
      <p>
        Transactions whose inputs are all owned or immutable skip Mysticeti.
        Each validator locks the input on first sight, signs, and the 2f+1
        certificate finishes it. No slot exists where a validator could "delay
        this until I send my own first".
      </p>
      <p>
        Wallet-to-wallet transfers, NFT mints without shared inputs, staking
        delegations: structurally not MEV targets.
      </p>

      <Callout variant="key" locale="en">
        This is Sui's biggest structural divergence from EVM. A plain transfer
        does not float in a mempool waiting for a builder. It hits validators
        directly and locks. The builder has no slot.
      </Callout>

      <h3>(b) No mempool</h3>
      <p>
        Sui has no globally-visible mempool. A transaction goes from a full
        node to validators; each validator only sees what reached it. "Watch
        the mempool and jump in front" is not a standard infrastructure pattern
        on Sui.
      </p>
      <p>
        Technically a validator can run a private bot directly wired to its
        node, but that requires that validator's cooperation and carries
        reputation and slashing risk.
      </p>

      <h2>3. What MEV still lives on Sui</h2>

      <h3>(a) Shared-object ordering games</h3>
      <p>
        Transactions touching shared objects (DeepBook pools, AMM pools, any
        shared state) get ordered by Mysticeti. The relative order of txs in
        the same round is the MEV surface.
      </p>

      <ul>
        <li>The leader picks its block's transaction order.</li>
        <li>The next round's validators (mostly) honor it.</li>
        <li>With 2f+1 support, the order commits as-is.</li>
      </ul>

      <p>
        If the leader inserts its own bot's txs before and after a victim, the
        sandwich above is exactly what happens. There is no protocol rule that
        rejects a "malicious" order from later rounds.
      </p>

      <h3>(b) DeepBook timing games</h3>
      <p>
        Order books surface tick-level price expectations. A market maker
        constantly refreshes its limit orders, and when it sees a likely
        through-tick fill, it adds a limit order one tick higher to push the
        victim's average up. This is off-chain bot play; Sui's structure does
        not block it.
      </p>

      <h3>(c) Liquidation MEV</h3>
      <p>
        Under-collateralized positions can be liquidated by anyone for a
        bonus. Bots race for the liquidation tx. Sui's structure makes the
        race come down to "who hits validators first", which is essentially
        back-running arbitrage.
      </p>

      <h3>(d) Oracle update arbitrage</h3>
      <p>
        Right after a Pyth or Switchboard price update lands, a bot that sees
        the new price first can trade against pools that have not yet
        re-quoted. Both market efficiency and MEV at the same time. A gray
        zone.
      </p>

      <h2>4. The shape of a bot</h2>
      <p>Ethereum mempool sniffing does not work on Sui. Instead, these patterns.</p>

      <ul>
        <li>
          <strong>Full-node WebSocket subscription.</strong> Stream
          TransactionEffects to detect price changes early.
        </li>
        <li>
          <strong>Direct pool polling.</strong> Poll DeepBook pool state every
          50–200 ms, react to tick changes.
        </li>
        <li>
          <strong>Oracle subscription.</strong> Watch Pyth update events, fire
          an arbitrage tx immediately after.
        </li>
      </ul>

      <p>
        The entry point of every Sui bot is "see events fast", then "ship one
        tx fast". The decisive variable is direct-to-validator latency.
      </p>

      <h2>5. Validator-extractable value</h2>
      <p>The value V a validator can extract from its protocol position.</p>

      <ul>
        <li>
          <strong>Leader slot.</strong> A Mysticeti leader picks its block's
          transaction order. It can place its own bot ahead and behind a
          victim.
        </li>
        <li>
          <strong>Network position.</strong> Validators receive every
          transaction first. Their colocated bot responds faster than anyone
          else's.
        </li>
      </ul>

      <p>
        Designs that shrink V: leader rotation that limits any single
        validator's frequency, plus ReputationScores that drop persistently
        missing validators from the leader pool.
      </p>

      <h2>6. How users defend themselves</h2>

      <ul>
        <li>
          <strong>Slippage caps on swaps.</strong> DeepBook market orders accept
          a <Chip mono>price_cap</Chip>. If price would cross it, the tx aborts.
          The most direct sandwich defense.
        </li>
        <li>
          <strong>Split large trades.</strong> 500 × 10 beats 5000 × 1. The
          attacker's expected profit per slice drops.
        </li>
        <li>
          <strong>TWAP orders.</strong> Time-weighted average execution.
          DeepBook v3 supports a TWAP order type natively.
        </li>
        <li>
          <strong>RFQ or intent routers.</strong> Pass the intent to a solver
          (7K, Aftermath Bridge). The solver guarantees a quoted price and
          eats the variance.
        </li>
      </ul>

      <h2>7. Where things are heading</h2>

      <ul>
        <li>
          <strong>Encrypted mempool.</strong> Time-locked encryption so
          validators see ciphertexts only and decrypt after consensus. SIP-49
          on Sui targets this. Bots cannot "see and react".
        </li>
        <li>
          <strong>Fair ordering.</strong> Mysticeti extensions that enforce
          arrival-time-based ordering. Active research.
        </li>
        <li>
          <strong>MEV-Share style auctions.</strong> Users expose part of their
          MEV and get rewarded. Not yet on Sui mainnet.
        </li>
      </ul>

      <Callout variant="good" locale="en" title="Recap">
        No mempool plus fast-path immunity means "ordinary transfer MEV" is
        structurally near zero on Sui. Shared-object trades remain a surface
        for sandwich, back-running, and liquidation races. Users defend with
        slippage caps, splits, TWAP, and intent routers. The protocol pushes
        toward encrypted mempool and fairer ordering.
      </Callout>
    </PageShell>
  );
}
