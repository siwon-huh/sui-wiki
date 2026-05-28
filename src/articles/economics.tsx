import { PageShell } from "@/components/page-shell";
import { CodeBlock } from "@/components/code-block";
import { Callout } from "@/components/callout";
import { Chip } from "@/components/chip";
import { SuiYield } from "@/components/diagram/sui-yield";
import { QuoteBoard } from "@/components/diagram/quote-board";
import type { Locale } from "@/i18n/locale";

const slug = "/economics";

export function EconomicsArticle({ locale }: { locale: Locale }) {
  if (locale === "ko") {
    return (
      <PageShell
        locale="ko"
        slug={slug}
        kicker="프로토콜 깊이 보기"
        title="Sui의 경제 모델"
        reading="14분"
        intro={
          <>
            Sui의 SUI 토큰에는 세 가지 흐름이 있습니다. 검증자에게 새로 발행되는
            보조금(inflation), 사용자가 내는 가스 수수료, 스토리지 펀드에서 나오는
            yield. 이 챕터는 그 셋이 어떻게 묶여 검증자와 스테이커에게 보상이 가는지,
            그리고 SUI 공급 곡선이 실제로 어떻게 움직이는지 봅니다.
          </>
        }
      >
        <SuiYield locale="ko" />

        <h2>1. 토큰의 본질</h2>
        <ul>
          <li>제네시스 공급 100억 SUI (Mainnet 2023년 5월).</li>
          <li>10년에 걸친 검증자 보조금이 끝나면 추가 발행은 0. 디플레이션이 아니라 ‘비인플레이션’ 디자인.</li>
          <li>스토리지 펀드는 ‘잠겨 있는’ SUI. 객체가 만들어질 때 들어가고 삭제될 때 나옵니다.</li>
        </ul>

        <h2>2. 세 가지 수익 원천</h2>

        <h3>(a) 검증자 보조금 (subsidy)</h3>
        <p>
          제네시스 직후에는 연간 약 1%의 보조금이 검증자에게 풀렸습니다. 이 값은 매년
          tapering 곡선을 따라 감소해, 2032~2033년경에는 0에 수렴합니다. 2026년 현재
          연간 약 0.42% 수준. 이 보조금이 검증자 풀의 ‘기본 소득’입니다.
        </p>

        <h3>(b) 사용자 가스 (computation + storage)</h3>
        <p>
          모든 트랜잭션은 가스를 냅니다. 두 부분으로 갈라집니다.
        </p>
        <ul>
          <li><strong>Computation gas</strong>는 검증자 풀로 흘러갑니다.</li>
          <li><strong>Storage gas</strong>는 스토리지 펀드로 들어갑니다.</li>
        </ul>

        <h3>(c) 스토리지 펀드 yield</h3>
        <p>
          스토리지 펀드는 잠긴 채 staking pool에 동참합니다. 그 yield는 다시 검증자에게
          분배됩니다. 객체를 영구히 들고 있는 ‘부담’에 대한 운영 보상입니다.
        </p>

        <CodeBlock
          lang="text"
          filename="rewards-per-epoch.txt"
          code={`검증자 풀(에폭당) = 보조금 + 컴퓨테이션 가스 + 스토리지 펀드 yield
스테이커 분배   = 검증자 풀 × (내 스테이크 / 총 스테이크) × (1 − 검증자 수수료)`}
        />

        <h2>3. 스토리지 펀드의 구조</h2>
        <p>
          단순히 ‘잠긴 SUI’가 아니라, 펀드 자체가 staking pool의 가상 참여자로 동작합니다.
        </p>

        <ul>
          <li>객체가 생성되면 그 객체의 storage cost가 펀드로 들어갑니다.</li>
          <li>객체가 삭제되면 그 객체의 storage rebate(99%)가 펀드 밖으로 빠져나갑니다.</li>
          <li>에폭마다 펀드는 staking pool의 yield rate에서 자기 share만큼 보상을 받습니다.</li>
          <li>이 보상은 다시 검증자 풀로 흘러갑니다. ‘유실되는’ SUI가 없습니다.</li>
        </ul>

        <p>
          1%의 ‘non-refundable’ storage 부분이 이 보상의 자금원입니다. 사용자가 객체를
          만들 때마다 그 1%가 펀드에 영구히 추가되고, 그 잔액에서 나오는 yield가 검증자에게
          돌아갑니다. 객체가 살아 있는 동안 ‘잠겨서’ 발생하는 검증자 부담을 보상하는
          구조.
        </p>

        <Callout variant="key" locale="ko">
          스토리지 펀드는 ‘무한히 자라는’ 시스템이 아닙니다. 객체가 삭제되면 99%가 나가고
          1%가 펀드 안에 남습니다. 정상 사용 패턴에서는 펀드 크기가 활성 객체 총량에
          비례해 안정 상태에 수렴합니다.
        </Callout>

        <h2>4. 검증자 수수료의 게임</h2>
        <p>
          각 검증자는 자기 수수료율을 매 에폭 시작에 발표합니다. 너무 높으면 위임자가
          빠지고, 너무 낮으면 운영비를 못 회수합니다. 메인넷 기준 평균 5~10% 사이에 모입니다.
        </p>

        <p>
          위임자는 ‘수수료 + 검증자 평판’으로 결정합니다. Mysticeti의 ReputationScores가
          낮은 검증자는 리더 슬롯에서 떨어지고, 자기에게 들어오는 보상도 같이 줄어듭니다.
          그래서 수수료뿐 아니라 다운타임/실패율이 직접적인 가격 요소.
        </p>

        <h2>5. 기준 가스 가격 (RGP)의 게임이론</h2>

        <QuoteBoard locale="ko" />
        <p>
          매 에폭 시작 시, 모든 검증자가 자기 견적(quote)을 제출합니다. ‘이 가격 이상이면
          실행하겠다’는 최저 단가. 프로토콜은 stake-가중 정렬 후 2f+1 percentile을 RGP로
          확정합니다(가장 비싼 1/3은 무시).
        </p>

        <ul>
          <li>견적이 너무 낮으면: 모든 가스가 그 가격으로 떨어지고 자기 수익도 낮아짐.</li>
          <li>견적이 너무 높으면: stake 가중 percentile에 안 들어 정해지는 RGP에 영향을 못 줌. 그동안 다른 검증자들이 결정.</li>
        </ul>

        <p>
          이 구조 때문에 RGP는 ‘대다수 검증자가 받아들이는 합리적 단가’로 수렴합니다.
          개별 검증자의 단독 가격 인상이 불가능. 이게 EIP-1559 base fee보다 일중 안정성이
          높은 이유.
        </p>

        <h2>6. 위임 한도와 슬래시</h2>
        <ul>
          <li>
            <strong>최소 stake.</strong> 검증자가 되려면 자체 stake + 위임 합산이 30M
            SUI 이상이어야 합니다. 매 에폭 경계에서 검사.
          </li>
          <li>
            <strong>위임 한도.</strong> 한 검증자의 stake share가 전체의 ~10%를 넘으면
            추가 위임이 거절됩니다(staking pool의 cap).
          </li>
          <li>
            <strong>슬래시.</strong> equivocation은 슬래시 사유. 다만 Sui 메인넷 현재
            슬래시 발생 사례는 없습니다. 더 자주 적용되는 건 ‘평판 점수 하락’과 보상
            감소입니다.
          </li>
        </ul>

        <h2>7. 공급 곡선의 실제 모양</h2>
        <p>
          연간 보조금이 점차 줄고 가스 수요가 늘어남에 따라, Sui의 공급 곡선은 다음 셋
          중 하나로 수렴합니다.
        </p>

        <ol>
          <li>
            <strong>비인플레이션 정상상태.</strong> 보조금 ≈ 사용자가 내는 storage가
            펀드에서 빠지지 않는 양. 공급이 사실상 안정.
          </li>
          <li>
            <strong>약한 디플레이션.</strong> 활성 객체가 줄어 펀드에서 빠지는 양이
            보조금을 초과. SUI가 실질적으로 ‘소각’되는 효과.
          </li>
          <li>
            <strong>약한 인플레이션.</strong> 활성 객체가 빠르게 늘면서 storage 잠금이
            보조금보다 큼. 공급은 늘지만 ‘유통량’ 측면에서는 잠긴 상태.
          </li>
        </ol>

        <p>
          어느 시나리오로 가느냐는 dApp 사용 패턴에 달려 있습니다. 게임 NFT처럼 객체를
          많이 만들고 적게 지우면 (3)으로, DEX처럼 객체를 만들었다 빠르게 지우면 (2)로
          기웁니다.
        </p>

        <h2>8. 위임 vs 자체 운영</h2>
        <p>
          일반 사용자는 거의 모두 ‘위임’ 쪽입니다. 자체 검증자 운영은 30M SUI 충족과
          24/7 운영 인프라가 필요. 위임 흐름은 단순합니다.
        </p>

        <CodeBlock
          lang="typescript"
          filename="stake.ts"
          code={`import { Transaction } from "@mysten/sui/transactions";

const tx = new Transaction();

// 위임할 코인을 분할
const [stakeCoin] = tx.splitCoins(tx.gas, [10_000_000_000n]); // 10 SUI

// SuiSystemState의 request_add_stake 호출
tx.moveCall({
  target: "0x3::sui_system::request_add_stake",
  arguments: [
    tx.object("0x5"),                // SuiSystemState
    stakeCoin,
    tx.pure.address(VALIDATOR_ADDR), // 위임 대상
  ],
});`}
        />

        <p>
          반환값은 <Chip mono>StakedSui</Chip> 객체. 출금하려면 같은 시스템 호출의
          <code> request_withdraw_stake</code>를 부르고, 다음 에폭 경계 후에 확정됩니다
          (epoch boundary 락업이 활성 시).
        </p>

        <Callout variant="good" locale="ko" title="요약">
          SUI 보상은 보조금 + 가스 + 스토리지 펀드 yield 세 갈래에서 옵니다. 보조금은
          tapering 곡선을 따라 0으로 수렴, 가스는 RGP가 매 에폭 검증자 정족수로 정해지고,
          스토리지 펀드는 객체 라이프사이클과 함께 부풀고 빠집니다. 사용자 입장에서 APY는
          위 셋의 합 / 총 스테이크 × (1 − 수수료)로 계산됩니다.
        </Callout>
      </PageShell>
    );
  }

  return (
    <PageShell
      locale="en"
      slug={slug}
      kicker="Protocol deep dive"
      title="The Sui economic model"
      reading="14 min"
      intro={
        <>
          Sui's SUI token has three flows. Validator subsidy (inflation), user
          gas, and the yield from the storage fund. This chapter walks how they
          combine into validator and staker rewards, and what shape the SUI
          supply curve actually takes.
        </>
      }
    >
      <SuiYield locale="en" />

      <h2>1. The token shape</h2>
      <ul>
        <li>Genesis supply: 10 billion SUI (mainnet May 2023).</li>
        <li>A 10-year validator subsidy schedule decays to zero. Not deflationary, "post-inflation" by design.</li>
        <li>The storage fund is locked SUI. It grows on object creation, drains on deletion.</li>
      </ul>

      <h2>2. Three reward sources</h2>

      <h3>(a) Validator subsidy</h3>
      <p>
        Just after genesis the subsidy was about 1% annually. It tapers each year
        and approaches zero around 2032-2033. Current rate, 2026: about 0.42%
        annual. This is the validator pool's "basic income".
      </p>

      <h3>(b) User gas (computation + storage)</h3>
      <p>Every transaction pays gas. It splits.</p>
      <ul>
        <li><strong>Computation gas</strong> flows into the validator pool.</li>
        <li><strong>Storage gas</strong> flows into the storage fund.</li>
      </ul>

      <h3>(c) Storage-fund yield</h3>
      <p>
        The locked storage fund participates in the staking pool. Its yield is
        redistributed to validators, paying them for the ongoing burden of
        serving historical state.
      </p>

      <CodeBlock
        lang="text"
        filename="rewards-per-epoch.txt"
        code={`validator pool (per epoch) = subsidy + computation gas + storage-fund yield
staker share              = pool × (your stake / total stake) × (1 − commission)`}
      />

      <h2>3. The storage fund's shape</h2>
      <p>
        Not just "locked SUI". The fund is a virtual participant in the staking
        pool.
      </p>

      <ul>
        <li>Object created → that object's storage cost enters the fund.</li>
        <li>Object deleted → 99% of that storage cost leaves the fund as rebate.</li>
        <li>Every epoch the fund earns the staking pool's yield rate on its balance.</li>
        <li>That earned yield flows into the validator pool. No SUI is "lost".</li>
      </ul>

      <p>
        The 1% non-refundable slice funds the long-term reward. Every created
        object permanently parks 1% in the fund, and that balance's yield is
        paid to validators. It is compensation for the burden of carrying that
        object's storage as long as it lives.
      </p>

      <Callout variant="key" locale="en">
        The storage fund is not unbounded. 99% leaves on deletion, 1% stays. In
        steady-state usage, the fund's size tracks the population of live
        objects.
      </Callout>

      <h2>4. The validator commission game</h2>
      <p>
        Each validator announces its commission rate at epoch start. Too high
        and delegators leave. Too low and operating cost is not covered. Mainnet
        rates cluster around 5–10%.
      </p>

      <p>
        Delegators pick based on commission <em>and</em> validator reputation.
        Mysticeti's ReputationScores demote validators that miss commits, which
        also cuts the rewards flowing through them. So uptime and miss rate are
        direct pricing inputs, not just commission.
      </p>

      <h2>5. RGP, the game-theoretic angle</h2>

      <QuoteBoard locale="en" />
      <p>
        At each epoch boundary every validator submits a quote: the minimum
        price at which they will execute. The protocol stake-sorts the quotes
        and takes the 2f+1 percentile as the epoch's reference gas price (the
        most expensive third is dropped).
      </p>

      <ul>
        <li>Quote too low: all gas drops to that price, your own revenue drops with it.</li>
        <li>Quote too high: the stake-weighted percentile excludes you, you do not move the RGP. Others decide.</li>
      </ul>

      <p>
        The result is that RGP converges to "the price the validator majority
        accepts". Single-validator price escalation is impossible. That is why
        intraday RGP is more stable than EIP-1559 base fee.
      </p>

      <h2>6. Delegation limits and slashing</h2>
      <ul>
        <li>
          <strong>Minimum stake.</strong> A validator's self-stake plus
          delegations must be at least 30M SUI to operate. Checked at every
          epoch boundary.
        </li>
        <li>
          <strong>Delegation cap.</strong> Once a validator's stake share crosses
          about 10% of total, additional delegations are refused.
        </li>
        <li>
          <strong>Slashing.</strong> Equivocation is slashable. Mainnet has not
          recorded a slashing event. More frequent in practice is the milder
          path: reputation drop → fewer leader slots → lower rewards.
        </li>
      </ul>

      <h2>7. What the supply curve actually looks like</h2>
      <p>
        As subsidy shrinks and gas demand grows, SUI's supply converges to one
        of three regimes.
      </p>

      <ol>
        <li>
          <strong>Post-inflation steady state.</strong> Subsidy ≈ what users pull
          back out of the storage fund. Effective supply stable.
        </li>
        <li>
          <strong>Mild deflation.</strong> Live objects shrink, fund outflow
          beats subsidy. SUI is effectively retired.
        </li>
        <li>
          <strong>Mild inflation.</strong> Live objects grow, storage locks
          outpace subsidy. Supply grows but locked.
        </li>
      </ol>

      <p>
        Which regime depends on dApp patterns. Game NFTs that mint many objects
        and rarely burn lean toward (3). DEXes that create and destroy objects
        quickly lean toward (2).
      </p>

      <h2>8. Delegation vs running a validator</h2>
      <p>
        Almost every retail holder delegates. Running a validator means 30M SUI
        and 24/7 infra. Delegation is one Move call.
      </p>

      <CodeBlock
        lang="typescript"
        filename="stake.ts"
        code={`import { Transaction } from "@mysten/sui/transactions";

const tx = new Transaction();

// Split out the SUI you want to stake
const [stakeCoin] = tx.splitCoins(tx.gas, [10_000_000_000n]); // 10 SUI

// Call request_add_stake on SuiSystemState
tx.moveCall({
  target: "0x3::sui_system::request_add_stake",
  arguments: [
    tx.object("0x5"),                // SuiSystemState
    stakeCoin,
    tx.pure.address(VALIDATOR_ADDR), // delegate to
  ],
});`}
      />

      <p>
        You get back a <Chip mono>StakedSui</Chip> object. To unstake, call
        <code> request_withdraw_stake</code> on the same system module. It
        settles after the next epoch boundary (or a lockup if one is active).
      </p>

      <Callout variant="good" locale="en" title="Recap">
        SUI rewards come from subsidy + gas + storage-fund yield. Subsidy tapers
        toward zero, gas is priced by validator-quorum RGP each epoch, and the
        storage fund inflates and deflates with the object lifecycle. Your APY
        is roughly (sum of those three) × (your share) × (1 − commission).
      </Callout>
    </PageShell>
  );
}
