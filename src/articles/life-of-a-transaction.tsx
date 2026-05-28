import { PageShell } from "@/components/page-shell";
import { CodeBlock } from "@/components/code-block";
import { Callout } from "@/components/callout";
import { Chip } from "@/components/chip";
import { TransactionFlow } from "@/components/diagram/transaction-flow";
import type { Locale } from "@/i18n/locale";

const slug = "/life-of-a-transaction";

export function LifeOfATransactionArticle({ locale }: { locale: Locale }) {
  if (locale === "ko") {
    return (
      <PageShell
        locale="ko"
        slug={slug}
        kicker="01화, 기초"
        title="Sui 트랜잭션의 일생"
        reading="12분"
        intro={
          <>
            거의 모든 체인이 같은 줄거리를 따릅니다. 지갑이 서명하고, 멤풀에 떠다니고,
            누군가 블록에 담고, 네트워크가 순서를 정하고, 상태가 바뀝니다. Sui도 비슷한
            박자를 타지만 누가 어떤 단계를 건너뛸 수 있는지가 다릅니다. 이 챕터는 그
            한 번의 흐름 전체를 따라가 봅니다. 지갑이 PTB를 만드는 순간부터, 풀노드가
            결과를 인덱서에 넘겨주는 순간까지.
          </>
        }
      >
        <TransactionFlow locale="ko" />

        <h2>1. Sui 트랜잭션이란 무엇인가</h2>
        <p>
          Sui 트랜잭션은 <strong>Programmable Transaction Block</strong>입니다.
          원자적으로 실행되는 명령들의 리스트, 그리고 각 명령이 소비하는 입력들이 함께
          묶여 있죠. 이더리움은 한 진입점을 호출하면 그 안에서 컨트랙트가 알아서 나머지를
          오케스트레이션하지만, Sui는 호출 그래프 자체를 지갑이 미리 짭니다. 어떤
          명령의 출력은 그 뒤 어느 명령의 입력으로도 그대로 들어갈 수 있습니다.
        </p>
        <p>
          TypeScript SDK로 짠 가장 단순한 예. SUI를 USDC로 바꾸고, USDC를 머니마켓에
          예치합니다.
        </p>

        <CodeBlock
          lang="typescript"
          filename="swap-and-deposit.ts"
          code={`import { Transaction } from "@mysten/sui/transactions";

const tx = new Transaction();

// 1. 가스 코인에서 10_000 MIST를 떼어낸다
const [coin] = tx.splitCoins(tx.gas, [10_000n]);

// 2. DeepBook v3로 SUI를 USDC로 스왑
const usdc = tx.moveCall({
  target: "0xdee9::pool::swap_exact_base_for_quote",
  arguments: [tx.object(POOL_ID), coin, tx.pure.u64(0)],
});

// 3. USDC를 머니마켓에 예치
const receipt = tx.moveCall({
  target: "0xlend::market::deposit",
  arguments: [tx.object(MARKET_ID), usdc],
});

// 4. 영수증을 사용자에게 전송
tx.transferObjects([receipt], tx.pure.address(SENDER));

const sig = await keypair.signTransaction(await tx.build({ client }));`}
        />

        <p>
          네 개의 명령, 원자적 실행, 서명 한 번. 1번에서 떼어낸 같은 코인이 가스도 같이
          냅니다. Sui는 가스를 특정 코인 객체에 묶기 때문에, 남은 예산은 마지막에 그
          코인으로 돌아옵니다.
        </p>

        <Callout variant="key" locale="ko">
          PTB의 원자성은 Move 호출 하나가 아니라 <em>명령</em> 단위로 강제됩니다.
          3번 명령이 실패하면 1번과 2번의 효과도 전부 되돌립니다. try/catch가
          없고, 한 블록의 결과는 하나뿐입니다.
        </Callout>

        <h2>2. 입력이 빠른 경로와 합의 경로를 가른다</h2>
        <p>
          Sui에는 실행 경로가 두 개 있는데, 어느 쪽을 탈지는 지갑이 정하지 않고
          입력이 정합니다. 모든 입력이 소유 객체이거나 불변이라면 <strong>빠른 경로</strong>를
          탑니다. 합의를 통째로 건너뜁니다. 입력 중 하나라도 공유 객체라면, 가령 어느
          오더북이나 클락처럼, <strong>합의 경로</strong>로 가서 Mysticeti를 거칩니다.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 not-prose my-6">
          <div className="rounded-lg border border-accent-border bg-accent-bg p-4">
            <div className="text-xs font-mono uppercase tracking-wider text-accent2 mb-2">빠른 경로</div>
            <ul className="text-sm space-y-1.5 text-inkSoft">
              <li>입력이 소유 + 불변만</li>
              <li>합의 불필요</li>
              <li>중앙값 약 250 ms</li>
              <li>서명 집계가 병목</li>
            </ul>
          </div>
          <div className="rounded-lg border border-warm-border bg-warm-bg p-4">
            <div className="text-xs font-mono uppercase tracking-wider text-warm mb-2">합의 경로</div>
            <ul className="text-sm space-y-1.5 text-inkSoft">
              <li>공유 객체가 하나라도</li>
              <li>Mysticeti DAG 통과</li>
              <li>중앙값 약 390 ms</li>
              <li>리더 회전이 병목</li>
            </ul>
          </div>
        </div>

        <p>
          지갑끼리 토큰 송금이 1초 안에 끝나는 이유가 여기에 있습니다. 공유 상태에 손을
          안 댑니다. 반면 DeepBook 풀에서 스왑을 하면 공유 객체에 손이 가니까 합의의
          비용을 함께 치릅니다.
        </p>

        <h2>3. 서명, 가스, 그리고 sender</h2>
        <p>
          오늘날 Sui는 6가지 키 방식을 지원합니다. 그 모두가 같은 32바이트 주소로
          해시됩니다. Ed25519, Secp256k1, Secp256r1, 멀티시그, zkLogin, 패스키. 트랜잭션
          하나에는 <em>sender</em> 주소가 하나지만, <em>sponsor</em>는 따로 둘 수 있습니다.
          의도는 sender가 승인하고, 가스는 sponsor가 냅니다.
        </p>

        <CodeBlock
          lang="json"
          filename="transaction-data.json"
          code={`{
  "kind": "ProgrammableTransaction",
  "sender": "0xa11ce…",
  "gas_data": {
    "payment": [{ "object_id": "0xc01n…", "version": 42, "digest": "0x…" }],
    "owner":   "0xbob",         // 선택적 sponsor
    "price":   750,             // 기준 가스 가격, MIST/u
    "budget":  10_000_000       // 0.01 SUI 상한
  },
  "expiration": { "epoch": 781 }
}`}
        />

        <p>
          서명 시점에 세 가지가 함께 박힙니다. 입력 객체들의 버전, 가스 코인의 버전,
          선택적인 에폭 만료. 다른 누군가가 그 버전들을 먼저 건드리면 검증자는 이 트랜잭션을
          거절합니다. 지갑은 최신 버전으로 재시도해야 합니다.
        </p>

        <Callout variant="warn" locale="ko">
          Sui에서 nonce는 카운터가 아닙니다. 입력의 <code>(object_id, version)</code>
          쌍이 곧 nonce입니다. 한 지갑이 보낸 트랜잭션들에 전역 순서는 없고, 객체별로만
          순서가 있습니다. 서로 다른 객체를 건드리는 같은 sender의 두 트랜잭션은 어느
          쪽이 먼저 들어갈지 모릅니다.
        </Callout>

        <h2>4. 제출, equivocation, quorum driver</h2>
        <p>
          지갑(또는 풀노드)이 트랜잭션을 모든 검증자에게 동시에 보냅니다. 각 검증자는
          같은 점검을 합니다. 서명이 유효한가, 입력 버전이 최신인가, 가스 예산이 최악의
          경우를 덮는가. 통과하면 검증자는 각 입력을 이 트랜잭션에 <em>잠그고</em> 서명된
          투표를 돌려줍니다.
        </p>
        <p>
          풀노드는 가중치 <Chip tone="accent">2f + 1</Chip>이 모일 때까지 투표를 모아
          <strong> 인증서</strong>로 묶고, 그 인증서를 다시 한 번 검증자들에게 재생합니다.
          첫 라운드는 같은 입력에 대해 어느 트랜잭션 하나를 고정하고, 두 번째 라운드는
          그 합의가 이루어졌다는 위조 불가능한 증명을 만듭니다.
        </p>

        <Callout variant="warn" locale="ko">
          한 지갑이 같은 소유 객체를 두 개의 평행 트랜잭션에 동시에 쓰려고 하면, 이게
          equivocation입니다. 검증자마다 다른 트랜잭션에 객체를 잠가버려서 어느 쪽도
          정족수를 채우지 못합니다. 객체는 현재 에폭이 끝날 때까지(약 24시간) 묶여
          있습니다. 지갑은 같은 입력을 쓰는 트랜잭션은 직렬화해서 보내야 합니다.
        </Callout>

        <h2>5. 공유 객체가 끼면 Mysticeti</h2>
        <p>
          공유 객체 트랜잭션이라면 인증서가 Mysticeti로 넘어갑니다. 이 합의 프로토콜은
          따로 마련한 <a href="/mysticeti">전용 챕터</a>에서 자세히 다룹니다. Mysticeti는
          약 250 ms마다 배치를 커밋합니다. 한 배치가 커밋되면, 그 안의 모든 공유 객체
          트랜잭션은 전역 순서 위에서 자기 자리를 받습니다.
        </p>

        <h2>6. 실행과 효과</h2>
        <p>
          순서가 정해진 트랜잭션(합의 경로) 또는 인증서를 받은 트랜잭션(빠른 경로)을
          검증자들이 병렬로 실행합니다. Move VM은 결정론적이라서, 정직한 검증자라면
          누구나 같은 <strong>TransactionEffects</strong>를 계산해 냅니다. 무엇이
          생성됐고, 무엇이 변경됐고, 무엇이 삭제됐고, 가스를 얼마나 썼는지.
        </p>

        <CodeBlock
          lang="json"
          filename="transaction-effects.json"
          code={`{
  "status": { "Success": null },
  "executed_epoch": 781,
  "gas_used": {
    "computation_cost": 750_000,
    "storage_cost":     228_000,
    "storage_rebate":   226_000,   // 해제된 스토리지의 99%
    "non_refundable":     2_280
  },
  "transaction_digest": "0xdEAd…",
  "created":  [{ "owner": { "AddressOwner": "0xa11ce" }, "reference": { … } }],
  "mutated":  [/* … */],
  "deleted":  [/* … */],
  "shared_objects": [/* (id, version_at_input) */],
  "events":   [/* 사용자가 발행한 이벤트들 */],
  "dependencies": ["0xprevdigest…"]
}`}
        />

        <p>
          검증자들은 이 효과 객체에 서명합니다. 같은 효과에 <Chip tone="accent">2f + 1</Chip>이
          서명을 모으는 순간 완결입니다. 지갑 입장에서는 그때부터 트랜잭션이 “발생”한
          것입니다.
        </p>

        <h2>7. 체크포인트, 정전이 되는 타임라인</h2>
        <p>
          2초마다 한 번씩, 스테이크 가중 라운드로빈으로 뽑힌 검증자가
          <strong> 체크포인트</strong>를 만듭니다. 그동안 최종 효과까지 도달한 트랜잭션
          digest들의 순서 리스트와 내용 commitment입니다. 다른 검증자들이 서명을
          더해 2f+1이 되면 그 체크포인트가 정전(canonical)이 됩니다. 풀노드는
          체크포인트로 부트스트랩, 프루닝, 동기화를 합니다.
        </p>
        <p>
          첫 에폭(epoch 0)은 2023년 5월 3일 제네시스에서 시작됐습니다. 현재 에폭은
          1119. 체크포인트는 정확히 2.0 초 간격으로 들어오고, 한 체크포인트에는
          300건에서 3 000건 사이의 트랜잭션이 묶입니다.
        </p>

        <h2>8. 인덱서, 풀노드, 그리고 바깥세상</h2>
        <p>
          체크포인트에 담기는 순간부터 트랜잭션이 외부에 보이기 시작합니다. 풀노드의
          <code> sui_getTransactionBlock</code>가 돌려주고, SuiVision과 SuiScan에 뜨고,
          공유 객체 상태를 폴링하는 dApp의 다음 응답에서 새 값이 나옵니다. 공식
          <code> sui-indexer</code> 같은 인덱서들은 체크포인트 내용을 Postgres로 흘려보내
          SQL 쿼리에 답할 수 있게 만듭니다.
        </p>

        <Callout variant="good" locale="ko" title="요약">
          PTB를 만들고, sender 키로 서명, 검증자들에게 전송, 2f+1 투표를 인증서로 묶음,
          공유 입력이 있으면 Mysticeti가 순서를 정함, 검증자들이 Move VM을 실행, 2f+1
          효과 서명이 모이면 완결, 체크포인트가 그 결과를 정전으로 박아 둠.
        </Callout>
      </PageShell>
    );
  }

  return (
    <PageShell
      locale="en"
      slug={slug}
      kicker="Chapter 01, Fundamentals"
      title="The life of a Sui transaction"
      reading="12 min"
      intro={
        <>
          Most chains follow the same script. A wallet signs, a mempool gossips, miners or
          validators include, the network agrees on an order, the state changes. Sui keeps
          the same beats, but changes who is allowed to skip which step. This chapter walks
          the whole flow, from the moment a wallet builds a Programmable Transaction Block
          to the moment a full node serves the result to an indexer.
        </>
      }
    >
      <TransactionFlow locale="en" />

      <h2>1. What a Sui transaction actually is</h2>
      <p>
        A Sui transaction is a <strong>Programmable Transaction Block</strong>. It is a list
        of commands that execute atomically, plus the inputs each command consumes. On
        Ethereum a transaction calls one entry point and lets the contract orchestrate from
        there. On Sui the wallet itself composes the call graph. Any command can take the
        output of any previous command as input.
      </p>
      <p>
        Here is a minimal PTB built with the TypeScript SDK. It swaps SUI for USDC and
        deposits the USDC into a lending market.
      </p>

      <CodeBlock
        lang="typescript"
        filename="swap-and-deposit.ts"
        code={`import { Transaction } from "@mysten/sui/transactions";

const tx = new Transaction();

// 1. take 10_000 MIST off the gas coin
const [coin] = tx.splitCoins(tx.gas, [10_000n]);

// 2. swap SUI for USDC via DeepBook v3
const usdc = tx.moveCall({
  target: "0xdee9::pool::swap_exact_base_for_quote",
  arguments: [tx.object(POOL_ID), coin, tx.pure.u64(0)],
});

// 3. deposit USDC into the lending market
const receipt = tx.moveCall({
  target: "0xlend::market::deposit",
  arguments: [tx.object(MARKET_ID), usdc],
});

// 4. send the receipt to the user
tx.transferObjects([receipt], tx.pure.address(SENDER));

const sig = await keypair.signTransaction(await tx.build({ client }));`}
      />

      <p>
        Four commands, atomic execution, one signature. The wallet pays gas from the very
        coin it is splitting from in command 1. Sui binds gas to a specific coin object, so
        any unused budget is refunded to that coin at the end.
      </p>

      <Callout variant="key" locale="en">
        A PTB's atomicity is enforced at the <em>command</em> level, not the Move call
        level. If command 3 aborts, the effects of commands 1 and 2 are discarded too.
        There is no try/catch. There is one outcome per block.
      </Callout>

      <h2>2. Owned vs shared inputs pick the path</h2>
      <p>
        Sui has two execution paths and the wallet does not choose between them. The inputs
        do. If every input is owned (by the sender, or immutable), the transaction takes
        the <strong>fast path</strong> and skips consensus entirely. If any input is shared,
        like a global order book or a clock object, it takes the <strong>consensus path</strong>
        through Mysticeti.
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 not-prose my-6">
        <div className="rounded-lg border border-accent-border bg-accent-bg p-4">
          <div className="text-xs font-mono uppercase tracking-wider text-accent2 mb-2">Fast path</div>
          <ul className="text-sm space-y-1.5 text-inkSoft">
            <li>only owned + immutable inputs</li>
            <li>no consensus required</li>
            <li>median latency around 250 ms</li>
            <li>bounded by signature aggregation</li>
          </ul>
        </div>
        <div className="rounded-lg border border-warm-border bg-warm-bg p-4">
          <div className="text-xs font-mono uppercase tracking-wider text-warm mb-2">Consensus path</div>
          <ul className="text-sm space-y-1.5 text-inkSoft">
            <li>any shared input</li>
            <li>through Mysticeti DAG</li>
            <li>median latency around 390 ms</li>
            <li>bounded by leader rotation</li>
          </ul>
        </div>
      </div>

      <p>
        This is why a token transfer between two wallets reaches finality in a quarter of
        a second. No shared state is touched. Swapping on a DeepBook pool, on the other
        hand, touches the pool (which is shared) and pays the consensus tax.
      </p>

      <h2>3. Signing, gas, and the sender</h2>
      <p>
        Sui supports six keying schemes today and all of them hash into the same 32-byte
        address. Ed25519, Secp256k1, Secp256r1, multisig, zkLogin, and passkey. A
        transaction has exactly one <em>sender</em> but may have a separate <em>sponsor</em>.
        The sender authorizes the intent, the sponsor pays the gas.
      </p>

      <CodeBlock
        lang="json"
        filename="transaction-data.json"
        code={`{
  "kind": "ProgrammableTransaction",
  "sender": "0xa11ce…",
  "gas_data": {
    "payment": [{ "object_id": "0xc01n…", "version": 42, "digest": "0x…" }],
    "owner":   "0xbob",         // optional sponsor
    "price":   750,             // reference gas price, MIST/u
    "budget":  10_000_000       // 0.01 SUI cap
  },
  "expiration": { "epoch": 781 }
}`}
      />

      <p>
        Three things get pinned at signing time. The versions of the input objects, the
        version of the gas coin, and an optional epoch deadline. If anything else writes to
        those objects first, the validators reject this transaction, and the wallet has to
        retry with fresher versions.
      </p>

      <Callout variant="warn" locale="en">
        On Sui, "nonce" is not a counter. It is the <code>(object_id, version)</code> pair
        of the inputs. There is no global ordering across one wallet's transactions, only
        an ordering per object. Two transactions from the same sender that touch disjoint
        owned objects can land in either order.
      </Callout>

      <h2>4. Submission, equivocation, and the quorum driver</h2>
      <p>
        The wallet (or its full node) sends the transaction to every validator in parallel.
        Each validator runs the same checks. Does the signature verify? Are the input
        versions current? Does the gas budget cover the worst case? If every check passes,
        the validator <em>locks</em> each input object to this transaction and returns a
        signed vote.
      </p>
      <p>
        The full node collects votes until it has at least <Chip tone="accent">2f + 1 stake</Chip>,
        bundles them into a <strong>certificate</strong>, and replays the certificate
        against the validators. The first round commits a single transaction per input.
        The second round provides unforgeable proof that consensus to do so was reached.
      </p>

      <Callout variant="warn" locale="en">
        If a wallet spends the same owned object in two parallel transactions, it
        equivocates. Different validators may lock the object to different transactions,
        neither reaches a quorum, and the object is wedged until the current epoch ends
        (about 24 h). Wallets MUST serialize transactions over the same input.
      </Callout>

      <h2>5. Mysticeti, when consensus is required</h2>
      <p>
        For shared-object transactions, the certificate goes to Mysticeti, the DAG-based
        consensus protocol covered in <a href="/en/mysticeti">its own chapter</a>. Mysticeti
        commits batches every 250 ms or so. Once a batch is committed, every shared-object
        transaction inside it has a deterministic position in the global order.
      </p>

      <h2>6. Execution and effects</h2>
      <p>
        Once a transaction has a position (consensus path) or a certificate (fast path),
        validators execute it in parallel. The Move VM is deterministic, so every honest
        validator computes the same <strong>TransactionEffects</strong>. Which objects
        were created, mutated, deleted, and how much gas was actually spent.
      </p>

      <CodeBlock
        lang="json"
        filename="transaction-effects.json"
        code={`{
  "status": { "Success": null },
  "executed_epoch": 781,
  "gas_used": {
    "computation_cost": 750_000,
    "storage_cost":     228_000,
    "storage_rebate":   226_000,   // 99% of freed storage
    "non_refundable":     2_280
  },
  "transaction_digest": "0xdEAd…",
  "created":  [{ "owner": { "AddressOwner": "0xa11ce" }, "reference": { … } }],
  "mutated":  [/* … */],
  "deleted":  [/* … */],
  "shared_objects": [/* (id, version_at_input) */],
  "events":   [/* user-emitted */],
  "dependencies": ["0xprevdigest…"]
}`}
      />

      <p>
        Validators sign these effects. Once <Chip tone="accent">2f + 1</Chip> have signed
        the same effects, the result is final. From the wallet's perspective, that is when
        the transaction has happened.
      </p>

      <h2>7. Checkpoints, the canonical timeline</h2>
      <p>
        Every two seconds a validator (rotated by stake-weighted round-robin) produces a
        <strong> checkpoint</strong>. It is an ordered list of transaction digests that
        have reached final effects, plus a content commitment. Other validators sign the
        checkpoint, and once 2f+1 have signed it becomes canonical. Full nodes use
        checkpoints to bootstrap, prune, and sync.
      </p>
      <p>
        The first epoch was bootstrapped from genesis on May 3, 2023. The current epoch is
        1119. Checkpoints arrive every 2.0 s on the dot and hold between 300 and 3 000
        transactions each.
      </p>

      <h2>8. Indexers, full nodes, and the outside world</h2>
      <p>
        From a checkpoint on, the transaction is observable. A full node returns it from
        <code> sui_getTransactionBlock</code>, SuiVision and SuiScan list it, and a dApp
        reading shared state sees the new value on its next poll. Indexers such as the
        official <code>sui-indexer</code> stream checkpoint contents into Postgres for SQL
        queries.
      </p>

      <Callout variant="good" locale="en" title="Recap">
        Build a PTB, sign with sender keypair, broadcast to validators, collect 2f+1 votes
        into a certificate. If shared inputs are involved, Mysticeti gives the transaction
        an order. Validators execute the Move VM, and 2f+1 effect signatures mean finality.
        A checkpoint then canonicalizes the result.
      </Callout>
    </PageShell>
  );
}
