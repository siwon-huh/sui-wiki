import { PageShell } from "@/components/page-shell";
import { CodeBlock } from "@/components/code-block";
import { Callout } from "@/components/callout";
import { Chip } from "@/components/chip";
import { GasMeter } from "@/components/diagram/gas-meter";
import type { Locale } from "@/i18n/locale";

const slug = "/gas-fee-explained";

export function GasFeeArticle({ locale }: { locale: Locale }) {
  if (locale === "ko") {
    return (
      <PageShell
        locale="ko"
        slug={slug}
        kicker="03화, 기초"
        title="가스, 스토리지, 그리고 환급"
        reading="10분"
        intro={
          <>
            Sui의 가스 회계에는 다른 체인에 잘 없는 기능이 하나 있습니다. 음수가 될 수
            있다는 점입니다. 한 트랜잭션에서 객체를 충분히 많이 지우면 네트워크가 오히려
            돈을 돌려줍니다. 왜 그런지 이해하려면 세 가지 숫자(기준 가스 가격, 연산
            버킷, 스토리지 펀드)와 이 셋을 묶는 제약을 봐야 합니다.
          </>
        }
      >
        <GasMeter locale="ko" />

        <h2>1. 단위, MIST</h2>
        <p>
          SUI는 소수점 9자리를 씁니다. 1 SUI = 10<sup>9</sup>{" "}
          <Chip mono tone="accent">MIST</Chip>. 가스는 연산 단위당 MIST로 표시합니다.
          2026년의 평범한 트랜잭션은 70만에서 500만 MIST 사이를 씁니다. SUI로 환산하면
          0.0007에서 0.005 SUI 정도입니다.
        </p>

        <h2>2. 가격, 검증자 정족수가 정합니다</h2>
        <p>
          매 에폭이 시작될 때 검증자 모두가 자기 견적을 제출합니다. 이 가격이면 실행하겠다는
          최저가입니다. 프로토콜은 2f+1 가중치 견적을 채택합니다. 가장 비싼 3분의 1을
          무시하는 스테이크 가중 중앙값이죠. 그 값이 에폭의 <strong>기준 가스 가격</strong>
          (RGP)이 됩니다. 2026년 5월 기준 RGP는 750 MIST/u입니다.
        </p>

        <p>
          사용자는 RGP보다 <em>높은</em> 가격을 직접 지정해서 혼잡할 때 검증자에게 더
          유리하게 만들 수 있습니다. 다만 검증자 정족수가 사후에 RGP를 올릴 수는 없습니다.
          한 번 정해진 RGP는 24시간 한 에폭 내내 고정입니다.
        </p>

        <Callout variant="info" locale="ko">
          이더리움에서는 가스 가격을 EIP-1559와 적응형 base fee로 사용자가 정합니다. Sui에서는
          가스 가격을 <em>검증자 정족수가</em> 에폭마다 한 번 정합니다. 일중 가격 안정성은
          훨씬 더 큽니다.
        </Callout>

        <h2>3. 비용, 세 갈래</h2>
        <p>
          Sui 트랜잭션에 부과되는 가스는 모두 MIST로 표시되는 세 가지의 합입니다.
        </p>
        <ol>
          <li>
            <strong>연산 비용</strong>: 일의 단위 수에 RGP를 곱한 값. 버킷에 들어갑니다(곧
            설명).
          </li>
          <li>
            <strong>스토리지 비용</strong>: 트랜잭션이 <em>생성한</em> 바이트 수에 바이트당
            고정 단가(현재 76 MIST/B)를 곱하고, 객체당 작은 오버헤드를 더합니다.
          </li>
          <li>
            <strong>스토리지 환급</strong>: 트랜잭션이 <em>해제한</em> 바이트 수에 같은
            단가를 곱한 값의 99%를 돌려줍니다. 나머지 1%는 환급되지 않는 검증자 풀로
            갑니다.
          </li>
        </ol>

        <p>
          <strong>총비용 = 연산 + 스토리지 − 환급.</strong> 환급이 앞 둘보다 크면 트랜잭션
          전체가 음수가 됩니다. 묵은 공유 리소스를 한꺼번에 정리하는 일이 돈을 버는 일이
          되는 셈입니다.
        </p>

        <h2>4. 왜 버킷일까</h2>
        <p>
          만약 검증자의 실행 비용이 연산 단위에 정확히 비례한다면, 같은 공유 객체에 약간
          다른 양의 Move를 돌린 두 트랜잭션은 미세하게 다른 가격을 내야 합니다. 수수료
          예측 가능성이 나빠지고, 더 안 좋게는 경계 부근에서 회계 장난의 동기가 생깁니다.
        </p>
        <p>
          Sui는 <strong>버킷팅</strong>으로 풉니다. 2026년 5월 기준 연산 버킷은 1 000에서
          5 000 000 단위 사이에 7개가 있고, 같은 버킷에 들어간 모든 트랜잭션은 같은 가격을
          냅니다. 4 800 단위와 5 200 단위는 둘 다 ‘modest’ 버킷 가격을 냅니다.
        </p>

        <CodeBlock
          lang="typescript"
          filename="buckets-mainnet-2026.ts"
          code={`// 프로토콜 v86 기준 연산 버킷
const COMPUTATION_BUCKETS = [
  { max:     1_000, name: "tiny",   price: 1_000 * RGP },
  { max:     5_000, name: "small",  price: 5_000 * RGP },
  { max:    10_000, name: "modest", price: 10_000 * RGP },
  { max:    20_000, name: "medium", price: 20_000 * RGP },
  { max:    50_000, name: "large",  price: 50_000 * RGP },
  { max:   100_000, name: "huge",   price: 100_000 * RGP },
  { max: 5_000_000, name: "max",    price: 5_000_000 * RGP },
];`}
        />

        <Callout variant="key" locale="ko">
          버킷이 있으니 ‘평범한 트랜잭션’의 수수료는 버킷 경계를 통째로 넘지 않는 한
          움직이지 않습니다. 지갑 입장에서는 같은 종류의 작업이 한 에폭 안에서 늘 같은
          가격으로 비치는 셈입니다.
        </Callout>

        <h2>5. 스토리지 펀드</h2>
        <p>
          트랜잭션이 객체를 만들 때 스토리지 비용은 <em>검증자에게 가지 않습니다</em>.
          프로토콜 소유의 <strong>스토리지 펀드</strong>로 들어갑니다. 이 펀드는 스테이킹
          풀의 일부로 운영되고, 거기서 나오는 수익이 검증자가 과거 상태를 계속 서빙해 주는
          대가로 분배됩니다. 그 객체가 나중에 지워지면, 처음에 받았던 스토리지 비용의
          99%가 펀드 밖으로 다시 흘러나와 그 객체를 지운 사람에게 돌아갑니다.
        </p>

        <div className="not-prose my-6 grid grid-cols-3 gap-3">
          <Box label="생성" tone="warm">
            사용자가 스토리지 비용 결제. <br /> → 펀드 증가.
          </Box>
          <Box label="유지" tone="default">
            펀드는 스테이킹된 상태. <br /> → 검증자가 수익을 받음.
          </Box>
          <Box label="삭제" tone="good">
            사용자가 99% 환급 받음. <br /> → 펀드 감소.
          </Box>
        </div>

        <p>
          이 구조 덕분에 다른 체인들이 싸게 제공하기 어려운 속성이 가능합니다. ‘여전히
          쓰이는 객체라면 무한정 저장’이라는 약속과, 그 저장을 책임지는 검증자에게 계속
          보상한다는 약속이 함께 굴러갑니다. 검증자의 지속적 보상은 환급되지 않는 1%에서
          나옵니다.
        </p>

        <h2>6. 가스 객체의 의미</h2>
        <p>
          이더리움에서 가스는 sender의 ETH 잔고에서 차감됩니다. Sui에서는 지갑이
          트랜잭션에 명시적으로 묶은 <em>특정 코인 객체</em>에서 차감됩니다. 트랜잭션은
          <Chip mono>gas_budget</Chip>을 설정하고, 그 코인이 그 예산만큼은 가지고 있어야
          합니다. 실행이 끝나면,
        </p>
        <ul>
          <li>정확히 부과된 금액이 그 가스 코인에서 빠집니다.</li>
          <li>쓰지 않은 예산은 코인에 그대로 남습니다.</li>
          <li>스토리지 환급은 그 가스 코인에 더해집니다.</li>
        </ul>

        <CodeBlock
          lang="typescript"
          filename="gas-budget.ts"
          code={`const tx = new Transaction();
tx.setSender(SENDER);
tx.setGasPrice(750);            // 단위당 MIST, 에폭 RGP 이상이어야
tx.setGasBudget(10_000_000);    // 0.01 SUI 상한
tx.setGasPayment([{ objectId: COIN_ID, version, digest }]);`}
        />

        <p>
          흔한 실수 하나. <code>gas_budget</code>을 너무 낮게 잡는 것. 검증자는 가스 부족
          실패에도 일을 한 만큼은 예산만큼 청구합니다. 지갑은 먼저 dry-run을 돌리고 안전
          배율을 더해 잡습니다.
        </p>

        <h2>7. 워크 예제, 스왑 한 건</h2>
        <p>
          2026년 5월 DeepBook v3에서 SUI를 USDC로 스왑하는 예를 풀어 봅시다.
        </p>
        <ul>
          <li>연산 단위는 약 6 800이지만 ‘modest’ 버킷(10 000 u)으로 올라갑니다.</li>
          <li>스토리지 생성은 약 480 B(풀, 수수료 누산기, 출력 코인).</li>
          <li>스토리지 해제는 약 96 B(입력 코인 객체가 소비됨).</li>
          <li>결과: <code>10 000 × 750 + 480 × 76 − 96 × 76 × 0.99</code> ≈ 약 7.5 mSUI 순비용.</li>
        </ul>

        <Callout variant="good" locale="ko" title="요약">
          비용 = 버킷 연산 × RGP + 생성_바이트 × 단가 − 해제_바이트 × 단가 × 0.99. 가격은
          에폭 내내 고정, 가스 코인은 실제 객체, 환급 때문에 정리가 저렴합니다.
        </Callout>
      </PageShell>
    );
  }

  return (
    <PageShell
      locale="en"
      slug={slug}
      kicker="Chapter 03, Fundamentals"
      title="Gas, storage, and rebates"
      reading="10 min"
      intro={
        <>
          Sui's gas accounting has a feature most chains do not. It can go negative. Delete
          enough objects in one transaction and the network pays you back. To see why, you
          have to look at three numbers (reference gas price, computation buckets, and the
          storage fund) and the constraint that ties them together.
        </>
      }
    >
      <GasMeter locale="en" />

      <h2>1. The unit, MIST</h2>
      <p>
        SUI has nine decimals. One SUI is 10<sup>9</sup>{" "}
        <Chip mono tone="accent">MIST</Chip>. Gas is denominated in MIST per unit of
        computation. A typical transaction in 2026 burns somewhere between 700 000 and
        5 000 000 MIST. In SUI terms, 0.0007 to 0.005.
      </p>

      <h2>2. The price, set by the validator quorum</h2>
      <p>
        At the start of each epoch every validator submits a quote, the minimum price at
        which they will execute. The protocol picks the 2f+1-weighted quote, a
        stake-weighted median that ignores the most expensive third. That number becomes
        the <strong>reference gas price</strong> (RGP) for the epoch. As of May 2026, RGP
        is 750 MIST per unit.
      </p>

      <p>
        A user can specify a <em>higher</em> price than the RGP to incentivize validators
        during congestion, but the validator quorum cannot retroactively raise the RGP. It
        is fixed for the whole 24-hour epoch.
      </p>

      <Callout variant="info" locale="en">
        On Ethereum, gas price is set by the user via EIP-1559 and an adaptive base fee.
        On Sui, gas price is set by the <em>validator quorum</em> once per epoch. The
        expected daily price stability is dramatically higher.
      </Callout>

      <h2>3. The cost, three components</h2>
      <p>
        The gas charged to a Sui transaction is the sum of three things, all in MIST.
      </p>
      <ol>
        <li>
          <strong>Computation cost</strong>: units of work times the RGP, bucketed (we
          will get to that in a second).
        </li>
        <li>
          <strong>Storage cost</strong>: bytes <em>created</em> by the transaction, times a
          constant per-byte rate (76 MIST per byte today), plus a small per-object overhead.
        </li>
        <li>
          <strong>Storage rebate</strong>: bytes <em>freed</em> by the transaction, times
          the same per-byte rate, paid out at 99 percent. The missing 1 percent goes to a
          non-refundable validator pool.
        </li>
      </ol>

      <p>
        <strong>Total = computation + storage − rebate.</strong> When rebate exceeds the
        other two, the transaction is net negative. Cleaning up old shared resources in
        batches can actually make money.
      </p>

      <h2>4. Why buckets?</h2>
      <p>
        If a validator's cost to execute a transaction were exactly proportional to its
        computation units, two transactions touching the same shared object but performing
        slightly different amounts of Move would pay slightly different prices. Fee
        predictability gets worse, and even worse, validators have an incentive to game
        accounting near boundary cases.
      </p>
      <p>
        Sui solves this with <strong>bucketing</strong>. There are seven computation
        buckets between 1 000 and 5 000 000 units (May 2026), and every transaction in a
        bucket pays the same price. A tx using 4 800 units and one using 5 200 units both
        pay the "modest" bucket price.
      </p>

      <CodeBlock
        lang="typescript"
        filename="buckets-mainnet-2026.ts"
        code={`// computation buckets at protocol v86
const COMPUTATION_BUCKETS = [
  { max:     1_000, name: "tiny",   price: 1_000 * RGP },
  { max:     5_000, name: "small",  price: 5_000 * RGP },
  { max:    10_000, name: "modest", price: 10_000 * RGP },
  { max:    20_000, name: "medium", price: 20_000 * RGP },
  { max:    50_000, name: "large",  price: 50_000 * RGP },
  { max:   100_000, name: "huge",   price: 100_000 * RGP },
  { max: 5_000_000, name: "max",    price: 5_000_000 * RGP },
];`}
      />

      <Callout variant="key" locale="en">
        Buckets mean the fee for a typical transaction does not move unless an entire
        bucket boundary is crossed. From a wallet's perspective, the same kind of
        operation costs the same amount every time within an epoch.
      </Callout>

      <h2>5. The storage fund</h2>
      <p>
        When a transaction creates an object, the storage cost <em>does not go to the
        validators</em>. It goes to the protocol-owned <strong>storage fund</strong>. The
        storage fund is invested as part of the staking pool. Its yield is redistributed
        to validators as their ongoing reward for serving historical state. When the
        object is deleted later, 99 percent of its original storage cost flows back out
        of the fund to whoever deleted it.
      </p>

      <div className="not-prose my-6 grid grid-cols-3 gap-3">
        <Box label="Create" tone="warm">
          User pays storage cost. <br /> → Storage fund grows.
        </Box>
        <Box label="Hold" tone="default">
          Storage fund is staked. <br /> → Validators earn yield.
        </Box>
        <Box label="Delete" tone="good">
          User receives 99% rebate. <br /> → Storage fund shrinks.
        </Box>
      </div>

      <p>
        This pays for a property other chains cannot cheaply offer. Unbounded storage for
        any object that is still in use, with validators continuously compensated for
        keeping it. The 1 percent non-refundable slice is what pays for that.
      </p>

      <h2>6. Gas object semantics</h2>
      <p>
        On Ethereum, gas is debited from the sender's ETH balance. On Sui, it is debited
        from a <em>specific coin object</em> that the wallet pins to the transaction. The
        transaction sets a <Chip mono>gas_budget</Chip>, and the coin must hold at least
        that much. At the end of execution:
      </p>
      <ul>
        <li>The exact charged amount is debited from the gas coin.</li>
        <li>Any unused budget stays in the coin.</li>
        <li>The storage rebate is added to the gas coin.</li>
      </ul>

      <CodeBlock
        lang="typescript"
        filename="gas-budget.ts"
        code={`const tx = new Transaction();
tx.setSender(SENDER);
tx.setGasPrice(750);            // MIST per unit, must be ≥ epoch RGP
tx.setGasBudget(10_000_000);    // 0.01 SUI cap
tx.setGasPayment([{ objectId: COIN_ID, version, digest }]);`}
      />

      <p>
        A common ergonomic mistake is setting <code>gas_budget</code> too low. Validators
        charge the user the budget's worth even on out-of-gas failure, because they did
        the work. Wallets dry-run first and add a safety multiplier.
      </p>

      <h2>7. Worked example, a swap</h2>
      <p>A SUI to USDC swap through DeepBook v3 in May 2026 looks like:</p>
      <ul>
        <li>Computation units: about 6 800, bucketed up to <em>modest</em> (10 000 units).</li>
        <li>Storage created: writes back about 480 B (pool, fee accumulator, output coin).</li>
        <li>Storage freed: about 96 B (the input coin object is consumed).</li>
        <li>Result: <code>10 000 × 750 + 480 × 76 − 96 × 76 × 0.99</code> ≈ 7.5 mSUI net.</li>
      </ul>

      <Callout variant="good" locale="en" title="Recap">
        Cost = bucketed computation × RGP + bytes_created × storage_rate − bytes_freed ×
        storage_rate × 0.99. The price is fixed for the epoch, the gas coin is a real
        object, and the rebate makes cleanup cheap.
      </Callout>
    </PageShell>
  );
}

function Box({
  label,
  tone,
  children,
}: {
  label: string;
  tone: string;
  children: React.ReactNode;
}) {
  const tones: Record<string, string> = {
    warm: "border-warm-border bg-warm-bg text-warm",
    default: "border-line bg-surface-soft text-muted",
    good: "border-good-border bg-good-bg text-good",
  };
  return (
    <div className={"rounded-lg border px-4 py-3 " + tones[tone]}>
      <div className="text-[11px] font-mono uppercase tracking-wider mb-1">{label}</div>
      <div className="text-sm text-inkSoft leading-relaxed">{children}</div>
    </div>
  );
}
