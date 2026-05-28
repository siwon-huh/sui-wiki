import { PageShell } from "@/components/page-shell";
import { CodeBlock } from "@/components/code-block";
import { Callout } from "@/components/callout";
import { Chip } from "@/components/chip";
import { SchedulerSim } from "@/components/diagram/scheduler-sim";
import { ObjectGraphSim } from "@/components/diagram/object-graph-sim";
import type { Locale } from "@/i18n/locale";

const slug = "/parallel-execution";

export function ParallelExecutionArticle({ locale }: { locale: Locale }) {
  if (locale === "ko") {
    return (
      <PageShell
        locale="ko"
        slug={slug}
        kicker="프로토콜 깊이 보기"
        title="병렬 실행 스케줄러"
        reading="13분"
        intro={
          <>
            Sui는 ‘체인 전체 상태를 한 스레드에 직렬화’하지 않습니다. 트랜잭션들이 서로
            다른 객체를 건드리면 동시에 실행됩니다. 이 챕터는 그 스케줄링이 정확히
            어떻게 일어나는지, 왜 가능한지, 그리고 한계가 어디에 있는지 봅니다.
          </>
        }
      >
        <SchedulerSim locale="ko" />

        <h2>1. ‘객체 단위 잠금’이 핵심</h2>
        <p>
          Ethereum의 mempool에서 두 트랜잭션은 같은 컨트랙트 스토리지 슬롯을 잠재적으로
          건드릴 수 있습니다. 그래서 EVM은 모든 트랜잭션을 한 줄로 직렬 처리합니다(EIP-3074나
          parallel EVM 연구가 시도하는 게 정확히 이 직렬성).
        </p>
        <p>
          Sui는 다릅니다. 트랜잭션은 입력 시점에 자기가 건드릴 <em>객체</em>를 명시적으로
          선언합니다. 검증자는 그 객체들을 잠그고, 다른 객체를 건드리는 트랜잭션과는
          충돌이 없으니 병렬로 실행합니다.
        </p>

        <h2>2. 입력 잠금 (Owner-Locked Inputs)</h2>
        <p>
          모든 트랜잭션의 입력은 정확히 어떤 객체를 어떤 버전에서 쓸지 명시합니다.
          <Chip mono> (object_id, version, digest)</Chip>의 튜플.
        </p>

        <CodeBlock
          lang="json"
          filename="locked-input.json"
          code={`{
  "inputs": [
    {
      "type": "Object",
      "kind": "ImmOrOwnedObject",
      "objectId": "0xc01n...",
      "version": "42",
      "digest": "0x..."
    },
    {
      "type": "Object",
      "kind": "SharedObject",
      "objectId": "0xpool...",
      "initialSharedVersion": "7"
    }
  ]
}`}
        />

        <p>
          ImmOrOwnedObject는 정확한 버전이 박혀 있어 검증자가 즉시 잠글 수 있습니다.
          SharedObject는 초기 버전만 있고, 정확한 입력 버전은 Mysticeti 합의 후에
          정해집니다.
        </p>

        <h2>3. 두 경로: 빠른 경로 vs 합의 경로</h2>

        <div className="not-prose my-6 grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="rounded-xl border border-good-border bg-good-bg p-4">
            <div className="text-[11px] font-mono uppercase tracking-wider text-good mb-2">
              빠른 경로 (Fast Path)
            </div>
            <p className="text-sm text-inkSoft leading-relaxed">
              모든 입력이 owned/immutable. 검증자는 객체를 즉시 잠그고 서명. 2f+1 서명이
              모이면 인증서 완성, Mysticeti 우회. 중앙값 약 250 ms 완결.
            </p>
          </div>
          <div className="rounded-xl border border-warm-border bg-warm-bg p-4">
            <div className="text-[11px] font-mono uppercase tracking-wider text-warm mb-2">
              합의 경로 (Consensus Path)
            </div>
            <p className="text-sm text-inkSoft leading-relaxed">
              입력에 shared 객체가 하나라도 있음. 인증서가 Mysticeti DAG에 들어가서 다른
              shared 객체 트랜잭션들과 전순서 결정. 중앙값 약 390 ms 완결.
            </p>
          </div>
        </div>

        <p>
          중요한 점은 ‘트랜잭션 안에 owned도 shared도 섞여 있을 수 있다’는 것. 그 경우는
          합의 경로로 갑니다(가장 엄격한 입력이 경로를 정함).
        </p>

        <h2>4. 그래서 정확히 무엇이 병렬인가</h2>

        <ul>
          <li>
            <strong>다른 owned 객체를 쓰는 두 빠른 경로 트랜잭션:</strong> 100% 병렬. 검증자
            CPU 코어가 충분하면 동시에 끝납니다.
          </li>
          <li>
            <strong>같은 owned 객체에 대한 두 트랜잭션:</strong> 두 번째는 첫 번째가
            끝날 때까지 막힙니다(또는 equivocation이면 둘 다 막힘).
          </li>
          <li>
            <strong>다른 shared 객체를 쓰는 합의 경로 트랜잭션들:</strong> 합의 단계에서는
            전순서가 정해지지만, 실행 단계에서는 서로 충돌이 없어 병렬로 실행됩니다.
          </li>
          <li>
            <strong>같은 shared 객체를 쓰는 두 합의 경로 트랜잭션:</strong> 합의 단계에서
            순서가 박히고, 실행도 그 순서대로 직렬.
          </li>
        </ul>

        <Callout variant="key" locale="ko">
          핵심: 합의가 ‘순서를 정하는’ 단계와 실행이 ‘충돌을 검사하는’ 단계가 분리되어
          있습니다. 같은 풀에 대한 두 스왑은 합의에서 순서가 박힙니다. 다른 풀에 대한 두
          스왑은 합의에서도 같이 들어 있지만 실행은 병렬.
        </Callout>

        <h2>5. 동적 필드와 입자 크기</h2>
        <p>
          DeepBook의 가격 트리, NFT 컬렉션, 게임 인벤토리 같은 큰 상태는 동적 필드로
          쪼개져 있습니다. 동적 필드는 부모와 독립된 객체이고, 각자 자기 (id, version)을
          가집니다. 그래서 같은 풀의 서로 다른 tick을 건드리는 두 트랜잭션은 거의 충돌이
          없습니다.
        </p>

        <CodeBlock
          lang="move"
          code={`use sui::dynamic_object_field as dof;

public struct Pool has key { id: UID, … }
public struct Tick has key, store { id: UID, price: u64, orders: …}

// 새 가격대 추가
dof::add(&mut pool.id, price, Tick { id: object::new(ctx), price, orders });

// 어떤 가격대 수정
let tick: &mut Tick = dof::borrow_mut(&mut pool.id, price);
// → 이 트랜잭션은 pool 자체를 잠그는 것이 아니라 pool의 그 동적 필드만 잠근다`}
        />

        <p>
          이게 ‘DeepBook이 메인넷에서 살아 돌아가는 이유’의 큰 부분입니다. 호가창 한 쪽
          tick 두드리는 트랜잭션이 다른 쪽 tick에 영향 없음.
        </p>

        <h2>6. 혼잡 제어: 같은 객체에 너무 몰릴 때</h2>
        <p>
          모두가 같은 shared 객체에 쏟아부으면 그 객체는 단일 ‘병목 lane’이 됩니다.
          Mysticeti가 순서를 정해도 그 순서를 실행하는 데 결국 직렬 시간이 듭니다.
        </p>

        <p>
          Sui는 이 상황을 두 가지로 완화합니다.
        </p>

        <ul>
          <li>
            <strong>Object-level congestion price.</strong> 한 shared 객체에 직전 에폭
            트래픽이 임계를 넘으면, 그 객체를 건드리는 트랜잭션의 가스 단가가 상승.
            user는 ‘이 풀이 비싸지면 다른 풀을 쓰자’는 신호를 받습니다.
          </li>
          <li>
            <strong>Soft bundles.</strong> 같은 shared 객체를 두드리는 트랜잭션들을 한
            consensus payload로 묶어, 합의 비용을 amortize. 실행 단계에선 여전히 직렬.
          </li>
        </ul>

        <h2>7. 동시성 모델의 한계</h2>

        <ul>
          <li>
            <strong>‘모두가 같은 풀’ 시나리오.</strong> 핫팟이 형성되면 그 풀에 대한 처리량은
            합의 + 직렬 실행의 곱으로 결정. 메인넷 한계는 단일 풀 기준 약 1k-2k tps.
          </li>
          <li>
            <strong>동적 필드 트리의 깊이.</strong> df 접근 자체에 약간의 비용. 너무 깊은
            트리는 가스가 비싸짐.
          </li>
          <li>
            <strong>Receiving 객체.</strong> 객체로 보낸 객체를 받는 트랜잭션은 부모와
            자식을 동시에 잠금. 충돌 가능성이 약간 늘어남.
          </li>
        </ul>

        <h2>8. 다른 체인과 비교</h2>

        <ul>
          <li>
            <strong>Ethereum.</strong> 단일 직렬 실행. 같은 글로벌 mempool에서 가스 가격
            경쟁.
          </li>
          <li>
            <strong>Solana Sealevel.</strong> 사용자가 트랜잭션에 ‘읽기/쓰기 슬롯’을
            선언. 슬롯 충돌이 없으면 병렬. Sui의 owned/shared 모델과 개념적으로 유사하지만,
            슬롯 단위가 ‘account’(좀 더 큼).
          </li>
          <li>
            <strong>Aptos Block-STM.</strong> 낙관적 실행. 모든 트랜잭션을 일단 병렬로
            돌리고 충돌 시 롤백. Sui처럼 입력을 선언 안 함. 충돌 빈도 높을수록 비효율.
          </li>
        </ul>

        <p>
          Sui의 모델은 ‘충돌을 사전에 알 수 있게 강제’하는 쪽입니다. 런타임에서 추측하지
          않고, 입력을 보면 그 자리에서 병렬화 가능 여부가 결정됩니다.
        </p>

        <h2>9. 직접 만들어 보기</h2>
        <p>
          위 시나리오들은 미리 짜인 케이스. 자유롭게 트랜잭션을 추가하고 어떻게 스케줄링
          되는지 확인해 볼 수 있습니다. 같은 sender가 같은 owned 객체를 두 번 건드릴 때,
          서로 다른 sender가 같은 shared 객체에 몰릴 때, 동적 필드 두 개가 분산될 때.
        </p>

        <ObjectGraphSim locale="ko" />

        <Callout variant="good" locale="ko" title="요약">
          Sui는 트랜잭션이 자기가 건드릴 객체를 입력으로 선언하게 강제합니다. 그래서
          owned-only 트랜잭션은 합의도 건너뛰고 즉시 병렬 실행. shared 트랜잭션은 합의에서
          전순서를 받지만, 다른 shared 객체를 건드리는 트랜잭션끼리는 실행 자체는 병렬.
          동적 필드가 큰 상태를 잘게 쪼개서 같은 풀 안에서도 병렬을 키웁니다.
        </Callout>
      </PageShell>
    );
  }

  return (
    <PageShell
      locale="en"
      slug={slug}
      kicker="Protocol deep dive"
      title="The parallel execution scheduler"
      reading="13 min"
      intro={
        <>
          Sui does not serialize all global state to a single thread.
          Transactions that touch different objects run at the same time. This
          chapter walks the scheduler, why it works, and where its limits sit.
        </>
      }
    >
      <SchedulerSim locale="en" />

      <h2>1. Object-level locking is the trick</h2>
      <p>
        On Ethereum, two pending transactions can potentially touch the same
        contract storage slot, so EVM serializes everything. (Parallel EVM
        research targets exactly that bottleneck.)
      </p>
      <p>
        Sui is different. Every transaction declares its <em>objects</em> at
        submission time. Validators lock those objects, and any transaction
        touching disjoint objects runs in parallel.
      </p>

      <h2>2. Owner-locked inputs</h2>
      <p>
        Every transaction input names a specific
        <Chip mono> (object_id, version, digest)</Chip> tuple.
      </p>

      <CodeBlock
        lang="json"
        filename="locked-input.json"
        code={`{
  "inputs": [
    {
      "type": "Object",
      "kind": "ImmOrOwnedObject",
      "objectId": "0xc01n...",
      "version": "42",
      "digest": "0x..."
    },
    {
      "type": "Object",
      "kind": "SharedObject",
      "objectId": "0xpool...",
      "initialSharedVersion": "7"
    }
  ]
}`}
      />

      <p>
        ImmOrOwnedObject pins an exact version; validators lock immediately.
        SharedObject pins only the initial shared version; the exact input
        version is fixed after Mysticeti consensus.
      </p>

      <h2>3. Two paths: fast and consensus</h2>

      <div className="not-prose my-6 grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="rounded-xl border border-good-border bg-good-bg p-4">
          <div className="text-[11px] font-mono uppercase tracking-wider text-good mb-2">
            Fast path
          </div>
          <p className="text-sm text-inkSoft leading-relaxed">
            Every input is owned or immutable. Validators lock instantly and
            sign. 2f+1 signatures form a certificate, Mysticeti is skipped.
            Median finality around 250 ms.
          </p>
        </div>
        <div className="rounded-xl border border-warm-border bg-warm-bg p-4">
          <div className="text-[11px] font-mono uppercase tracking-wider text-warm mb-2">
            Consensus path
          </div>
          <p className="text-sm text-inkSoft leading-relaxed">
            At least one shared input. The certificate enters Mysticeti's DAG
            for a total order with other shared-object transactions. Median
            finality around 390 ms.
          </p>
        </div>
      </div>

      <p>
        If a transaction mixes owned and shared inputs, the strictest rule wins:
        it takes the consensus path.
      </p>

      <h2>4. What runs in parallel, exactly</h2>

      <ul>
        <li>
          <strong>Two fast-path txs over different owned objects.</strong> Fully
          parallel. With enough validator cores they finish simultaneously.
        </li>
        <li>
          <strong>Two txs over the same owned object.</strong> The second waits
          for the first (or, on equivocation, both are stuck).
        </li>
        <li>
          <strong>Two consensus-path txs over different shared objects.</strong>
          They share a Mysticeti batch but execute in parallel afterward.
        </li>
        <li>
          <strong>Two consensus-path txs over the same shared object.</strong>
          Consensus pins an order; execution honors that order serially.
        </li>
      </ul>

      <Callout variant="key" locale="en">
        Consensus and execution are decoupled. Two swaps on the same pool get an
        order from consensus. Two swaps on different pools land in the same
        consensus batch but execute in parallel.
      </Callout>

      <h2>5. Dynamic fields and granularity</h2>
      <p>
        DeepBook's price tree, an NFT collection's NFTs, a game inventory, all
        live as dynamic fields. Dynamic fields are independent objects with
        their own (id, version). So two transactions touching different ticks
        of the same pool barely contend.
      </p>

      <CodeBlock
        lang="move"
        code={`use sui::dynamic_object_field as dof;

public struct Pool has key { id: UID, … }
public struct Tick has key, store { id: UID, price: u64, orders: …}

// Add a new price level
dof::add(&mut pool.id, price, Tick { id: object::new(ctx), price, orders });

// Touch one specific level
let tick: &mut Tick = dof::borrow_mut(&mut pool.id, price);
// → only that dynamic field locks, not the pool object itself`}
      />

      <p>
        This is most of why DeepBook works on mainnet. Hitting one tick does
        not block another.
      </p>

      <h2>6. Congestion control on hot objects</h2>
      <p>
        When everyone targets the same shared object, that object becomes a
        single serial lane. Mysticeti orders them, but executing the order takes
        time.
      </p>

      <p>Sui mitigates this two ways.</p>

      <ul>
        <li>
          <strong>Object-level congestion price.</strong> If a shared object's
          prior-epoch traffic crosses a threshold, the per-tx gas multiplier on
          that object rises. Users see "this pool got expensive, try another".
        </li>
        <li>
          <strong>Soft bundles.</strong> Multiple transactions on the same
          shared object are bundled into a consensus payload so the per-block
          consensus cost amortizes. Execution stays serial.
        </li>
      </ul>

      <h2>7. Limits of the concurrency model</h2>

      <ul>
        <li>
          <strong>The "everyone on the same pool" scenario.</strong> If one pool
          becomes the hot spot, its throughput is bounded by consensus latency
          × per-tx execution time. Single-pool throughput tops out around 1–2k
          TPS on mainnet.
        </li>
        <li>
          <strong>Deep dynamic-field trees.</strong> DF access costs gas. Very
          deep trees become expensive.
        </li>
        <li>
          <strong>Receiving objects.</strong> Receiving an object-to-object
          transfer locks the parent and the child together, slightly increasing
          contention.
        </li>
      </ul>

      <h2>8. Compared to other chains</h2>

      <ul>
        <li>
          <strong>Ethereum.</strong> Single-threaded execution. Gas price
          competition across one global mempool.
        </li>
        <li>
          <strong>Solana Sealevel.</strong> Transactions declare their
          read/write account list. Disjoint accounts mean parallel execution.
          Conceptually close to Sui, but the unit is "account" rather than
          "object", which is coarser.
        </li>
        <li>
          <strong>Aptos Block-STM.</strong> Optimistic concurrency. Run
          everything in parallel, roll back on conflict. No explicit input
          declaration. Higher conflict rates hurt efficiency.
        </li>
      </ul>

      <p>
        Sui's model forces conflicts to be visible up front. No runtime
        guessing. The inputs tell you what is parallel.
      </p>

      <h2>9. Build your own</h2>
      <p>
        The scenarios above are preset. This freeform sandbox lets you add
        transactions and watch how the scheduler colors them — same sender
        touching the same owned object twice, two senders piling onto a shared
        object, dynamic fields splitting the load.
      </p>

      <ObjectGraphSim locale="en" />

      <Callout variant="good" locale="en" title="Recap">
        Sui forces every transaction to declare its objects. Owned-only txs
        skip consensus and run in parallel immediately. Shared-object txs get
        ordered by Mysticeti but still execute in parallel against disjoint
        shared objects. Dynamic fields split large state into independent
        children so even one pool can host many concurrent operations.
      </Callout>
    </PageShell>
  );
}
