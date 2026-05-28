import { PageShell } from "@/components/page-shell";
import { CodeBlock } from "@/components/code-block";
import { Callout } from "@/components/callout";
import { Chip } from "@/components/chip";
import { OwnershipSpectrum } from "@/components/diagram/object-graph";
import { ObjectLifecycle } from "@/components/diagram/object-lifecycle";
import type { Locale } from "@/i18n/locale";

const slug = "/move-deep-dive-1";

export function MoveDeepDive1Article({ locale }: { locale: Locale }) {
  if (locale === "ko") {
    return (
      <PageShell
        locale="ko"
        slug={slug}
        kicker="06화, Move"
        title="Move 심화 1편, 객체"
        reading="14분"
        intro={
          <>
            Ethereum과 Sui 사이에서 가장 큰 머릿속 전환은 ‘상태의 단위가 계정의 슬롯이
            아니라 <em>객체</em>’라는 사실입니다. 객체는 identity, version, owner, type을
            가집니다. 프로토콜의 흥미로운 결정 대부분(병렬성, 빠른 경로, 가스)이, 트랜잭션이
            어떤 종류의 객체를 건드리느냐에서 출발합니다.
          </>
        }
      >
        <h2>1. 객체란, 메커니즘 측면에서</h2>
        <p>
          런타임 차원에서 객체는 튜플 한 개입니다. Move 타입 시스템이 그 모양을 강제하고,
          런타임은 <code>id</code>로 색인합니다.
        </p>

        <CodeBlock
          lang="rust"
          filename="개념도"
          code={`Object {
    id:        ObjectID,        // 32 bytes, 전역 고유
    version:   SequenceNumber,  // 단조 증가, 객체별
    digest:    ObjectDigest,    // 콘텐츠의 해시
    owner:     Owner,           // AddressOwner | ObjectOwner | Shared | Immutable
    type_:     StructTag,       // package::module::Struct<type_args>
    contents:  BCS 인코딩된 필드,
    storage_rebate: u64,        // 이 객체를 지울 때 환급되는 MIST
}`}
        />

        <p>
          Move 소스에서 객체는 <Chip mono>key</Chip> 능력을 가진 구조체 중 첫 필드가{" "}
          <Chip mono>UID</Chip>인 것입니다. UID는 불투명합니다. 복사도 drop도 할 수
          없습니다.
        </p>

        <CodeBlock
          lang="move"
          code={`public struct Sword has key, store {
    id: UID,
    damage: u64,
    durability: u64,
}`}
        />

        <h2>2. 네 가지 소유 모드</h2>
        <p>
          모든 객체는 정확히 네 가지 소유 상태 중 하나에 있습니다. 그 상태가 누가 그 객체를
          트랜잭션 입력으로 쓸 수 있는지, 그 트랜잭션이 어떤 합의 경로를 타는지를 정합니다.
        </p>

        <OwnershipSpectrum locale="ko" />

        <h3>Owned, 단일 쓰기, 빠른 경로</h3>
        <p>
          소유 객체는 단일 주소에 매핑되어 있습니다. 그 주소만 객체를 입력으로 쓰는
          트랜잭션에 서명할 수 있습니다. 같은 지갑의 서로 다른 두 소유 객체는, 서로 다른
          트랜잭션이 병렬로 건드릴 수 있습니다. Sui 병렬성의 주된 출처가 여기입니다. 지갑 간
          평범한 거래 대부분이 이 구간에 머무릅니다.
        </p>

        <h3>Shared, 다중 쓰기, 합의 필요</h3>
        <p>
          공유 객체는 전역 주소에 살고 있고, 누구나 그것을 입력으로 트랜잭션을 보낼 수
          있습니다. 검증자 간 변경 순서를 결정론적으로 유지하기 위해, 모든 공유 객체
          트랜잭션은 Mysticeti를 통과해야 합니다. 공유는 아껴 쓰세요. 병목입니다.
        </p>

        <CodeBlock
          lang="move"
          code={`use sui::transfer;

public fun publish_pool(p: Pool) {
    transfer::share_object(p);  // 이후 전송 불가
}`}
        />

        <h3>Immutable, 모두가 읽고 아무도 못 씀</h3>
        <p>
          <Chip mono>transfer::freeze_object</Chip>를 호출하면 객체의 변경 가능성이 영구적으로
          사라집니다. 배포된 Move 패키지는 본디 불변입니다. 합의를 거치지 않고 읽히면서
          오랫동안 변하지 않아야 하는 데이터(<code>CoinMetadata</code>)에는 이걸 씁니다.
        </p>

        <h3>Object-owned(랩핑, 동적)</h3>
        <p>
          어떤 객체는 다른 객체에 소유될 수 있습니다. 두 가지 방법: <em>랩핑</em>(구조체
          필드로 저장)과 <em>dynamic object field</em>(런타임에서 <code>dof::add</code>로
          붙이기). 둘 다 최상위 주소성을 잃습니다. 안에 든 객체를 쓰려면 부모를 거쳐야
          합니다.
        </p>

        <h2>3. 전송 API</h2>
        <p>
          Move의 <code>sui::transfer</code> 모듈은 객체에 대한 네 가지 동작을 제공합니다.
          가시성 규칙이 핵심입니다. 그 객체 타입을 <em>정의한 모듈</em>만이 이 동작들을
          호출할 수 있습니다. 그 규칙이 없으면 어떤 무관한 모듈이 당신의{" "}
          <code>Sword</code>를 freeze 해 버릴 수 있습니다.
        </p>

        <CodeBlock
          lang="move"
          code={`module sui::transfer {
    /// 주소로 전송. obj의 정의 모듈만 호출 가능.
    public fun transfer<T: key>(obj: T, to: address);

    /// 공유로 전환. 정의 모듈만.
    public fun share_object<T: key>(obj: T);

    /// 동결. 정의 모듈만.
    public fun freeze_object<T: key>(obj: T);

    /// "receive": 소유한 객체로 보낸 객체를 받아들인다.
    public fun receive<T: key>(parent: &mut UID, ticket: Receiving<T>): T;

    /// public_ 변종: 같은 동작이지만 T: store 필요.
    public fun public_transfer<T: key + store>(obj: T, to: address);
    public fun public_share_object<T: key + store>(obj: T);
    public fun public_freeze_object<T: key + store>(obj: T);
}`}
        />

        <Callout variant="key" locale="ko">
          <code>public_</code> 변종은 ‘누구나 옮겨도 좋다’고 동의한 객체(즉 <code>store</code>가
          있는 것)를 위해 존재합니다. <code>store</code>가 없으면 객체는 ‘sovereign’합니다.
          이 객체가 어디로 가는지는 자기 모듈 코드만 결정할 수 있습니다. 게임 아이템이
          어떤 무관한 리스팅 컨트랙트에 흘러들지 못하게 보장하는 방법이 이것입니다.
        </Callout>

        <h2>4. 버전과 ABA 안전성</h2>
        <p>
          객체를 변경할 때마다 version이 올라갑니다. 검증자는 입력을{" "}
          <Chip mono>(id, version)</Chip>으로 잠그고, 같은 객체의 옛 버전은 다시 쓸 수
          없습니다. ‘이 트랜잭션을 다른 시점에 재생하자’ 같은 공격은 프로토콜 차원에서
          문법 오류입니다. 그 트랜잭션이 박아 둔 version이 더 이상 체인의 현재 상태와
          일치하지 않거든요.
        </p>

        <CodeBlock
          lang="json"
          filename="객체 참조"
          code={`{
  "objectId": "0xc01n…",
  "version": "42",
  "digest":  "0x9af…",
  "owner":   { "AddressOwner": "0xa11ce…" }
}`}
        />

        <h2>5. 객체에 객체 보내기</h2>
        <p>
          2024년 이후 Sui는 ‘객체를 다른 객체에게 전송하기’를 지원합니다. 받는 쪽이
          자동으로 들어오는 건 아니고, 대신 <code>Receiving&lt;T&gt;</code> 티켓이 생깁니다.
          받는 객체의 정의 모듈이 이걸 redeem 할 수 있습니다.
        </p>

        <CodeBlock
          lang="move"
          code={`use sui::transfer::{Self, Receiving};

public fun collect_reward<T: key + store>(
    vault: &mut Vault,
    reward: Receiving<T>,
): T {
    // vault로 보내진 보상을 어떻게 처리할지는 이 모듈만 결정 가능
    transfer::receive(&mut vault.id, reward)
}`}
        />

        <p>
          이 ‘객체에 보내기’ 패턴이 accumulator, escrow vault, orderbook 정산 같은 구조의
          뼈대입니다.
        </p>

        <ObjectLifecycle locale="ko" />

        <h2>6. 삭제와 스토리지 환급</h2>
        <p>
          객체 삭제는 두 단계입니다. 구조체를 분해한 뒤 그 UID에{" "}
          <code>object::delete</code>를 호출합니다. 런타임은 삭제를 보고, 상태에서 객체를
          빼고, 그 객체의 <Chip mono>storage_rebate</Chip>를 트랜잭션의 환급 버킷에
          더합니다. 그 환급은 가스 코인으로 다시 흘러갑니다(자세한 건{" "}
          <a href="/gas-fee-explained">가스 챕터</a>).
        </p>

        <CodeBlock
          lang="move"
          code={`public fun destroy(sword: Sword) {
    let Sword { id, damage: _, durability: _ } = sword;
    object::delete(id);
}`}
        />

        <h2>7. 컨트랙트 작성 방식이 어떻게 바뀌나</h2>

        <ul>
          <li>
            <strong>병렬성이 공짜.</strong> 서로 다른 두 소유 객체를 건드리는 두 트랜잭션은
            절대 충돌하지 않고, 런타임이 다른 코어에서 돌립니다.
          </li>
          <li>
            <strong>재진입 없음.</strong> fallback도, Move 호출 도중의 cross-contract
            호출도 없습니다. PTB 안무가가 컨트랙트 안이 아니라 지갑에 살고 있습니다.
          </li>
          <li>
            <strong>스토리지가 진짜 리소스.</strong> 객체를 만들 때마다 스토리지 비용을
            묶어 두고, 지울 때마다 돌려받습니다. 상태를 쌓아 두는 설계는 환급 회계가
            벌점을 줍니다.
          </li>
          <li>
            <strong>값을 패스하면서 조립.</strong> 모듈은 프리미티브만 노출하고, 지갑의
            PTB가 그것들을 사슬로 엮습니다. 컨트랙트가 외부로 호출하지 않으니, 재진입 락도
            잡지 않습니다.
          </li>
        </ul>

        <Callout variant="good" locale="ko" title="요약">
          객체는 identity, version, owner, type을 가집니다. owned는 빠른 경로, shared는
          Mysticeti, immutable은 영구 읽기 전용, wrapped/dynamic은 부모 안에 삽니다. 무엇을
          어떻게 할 수 있는지는 그 타입의 정의 모듈이 정합니다.
        </Callout>
      </PageShell>
    );
  }

  return (
    <PageShell
      locale="en"
      slug={slug}
      kicker="Chapter 06, Move"
      title="Move Deep Dive I, Objects"
      reading="14 min"
      intro={
        <>
          The biggest mental shift between Ethereum and Sui is that the unit of state is
          not an account's slot. It is an <em>object</em>. Objects have identity, a
          version, an owner, and a type. Most of the protocol's interesting decisions
          (parallelism, fast path, gas) are downstream of what kind of object a
          transaction touches.
        </>
      }
    >
      <h2>1. What an object is, mechanically</h2>
      <p>
        At the runtime level, an object is a tuple. The Move type system enforces the
        shape and the runtime indexes them by <code>id</code>.
      </p>

      <CodeBlock
        lang="rust"
        filename="conceptual"
        code={`Object {
    id:        ObjectID,        // 32 bytes, globally unique
    version:   SequenceNumber,  // monotonically increasing, per-object
    digest:    ObjectDigest,    // hash of the contents
    owner:     Owner,           // AddressOwner | ObjectOwner | Shared | Immutable
    type_:     StructTag,       // package::module::Struct<type_args>
    contents:  BCS encoded fields,
    storage_rebate: u64,        // MIST refunded when this object is deleted
}`}
      />

      <p>
        In Move source, an object is any struct with the <Chip mono>key</Chip> ability
        whose first field is a <Chip mono>UID</Chip>. The UID is opaque. You cannot copy
        or drop it.
      </p>

      <CodeBlock
        lang="move"
        code={`public struct Sword has key, store {
    id: UID,
    damage: u64,
    durability: u64,
}`}
      />

      <h2>2. Four flavors of ownership</h2>
      <p>
        Every object is in exactly one of four ownership states. The state decides who can
        use it as a transaction input and what consensus path the transaction takes.
      </p>

      <OwnershipSpectrum locale="en" />

      <h3>Owned, single-writer, fast-path eligible</h3>
      <p>
        An owned object is mapped to a single address. Only that address can sign a
        transaction that uses it. Two owned objects of the same wallet can be touched by
        different transactions in parallel. This is the primary source of Sui's
        parallelism. Most wallet-to-wallet activity lives in this regime.
      </p>

      <h3>Shared, multi-writer, consensus required</h3>
      <p>
        A shared object lives at a global address. Anyone can submit a transaction that
        uses it. To keep the order of mutations deterministic across validators, every
        shared-object transaction has to pass through Mysticeti. Use shared sparingly.
        They are the bottleneck.
      </p>

      <CodeBlock
        lang="move"
        code={`use sui::transfer;

public fun publish_pool(p: Pool) {
    transfer::share_object(p);  // can no longer be transferred
}`}
      />

      <h3>Immutable, read by all, write by none</h3>
      <p>
        Calling <Chip mono>transfer::freeze_object</Chip> permanently removes an object's
        mutability. Published Move packages are immutable by construction. You freeze
        a data object when you want it readable without consensus and unchanged forever,
        like a <code>CoinMetadata</code>.
      </p>

      <h3>Object-owned (wrapped, dynamic)</h3>
      <p>
        An object can be owned by another object. Two ways. <em>Wrapping</em> (store it as
        a struct field) and <em>dynamic object fields</em> (attach it at runtime with
        <code> dof::add</code>). Both lose top-level addressability. To use the inner
        object you have to go through the parent.
      </p>

      <h2>3. The transfer surface</h2>
      <p>
        Move's <code>sui::transfer</code> module exposes four operations on an object. The
        visibility rule is the important part. Only the <em>defining module</em> of the
        object's type can call any of them. Without that rule, your <code>Sword</code>
        could be frozen by a random module the sword never imported.
      </p>

      <CodeBlock
        lang="move"
        code={`module sui::transfer {
    /// Send to an address. Requires obj's defining module to call.
    public fun transfer<T: key>(obj: T, to: address);

    /// Make it shared. Defining module only.
    public fun share_object<T: key>(obj: T);

    /// Freeze. Defining module only.
    public fun freeze_object<T: key>(obj: T);

    /// "Receive": accept an object sent to an object you own.
    public fun receive<T: key>(parent: &mut UID, ticket: Receiving<T>): T;

    /// Public variants: same operations but require T: store.
    public fun public_transfer<T: key + store>(obj: T, to: address);
    public fun public_share_object<T: key + store>(obj: T);
    public fun public_freeze_object<T: key + store>(obj: T);
}`}
      />

      <Callout variant="key" locale="en">
        The <code>public_</code> variants exist for objects that opt in to being movable by
        anyone (by adding <code>store</code>). Without <code>store</code>, your object is
        "sovereign". Only your module's code can decide where it goes. That is how a game
        can guarantee its sword never ends up in some random listing contract.
      </Callout>

      <h2>4. Versions and ABA safety</h2>
      <p>
        Every mutation of an object bumps its version. Validators lock inputs by
        <Chip mono>(id, version)</Chip>. An old version of the same object cannot be
        reused. This makes the "replay this transaction at a different time" attack a
        syntax error at the protocol level. The version it pinned to no longer matches
        the current chain state.
      </p>

      <CodeBlock
        lang="json"
        filename="object reference"
        code={`{
  "objectId": "0xc01n…",
  "version": "42",
  "digest":  "0x9af…",
  "owner":   { "AddressOwner": "0xa11ce…" }
}`}
      />

      <h2>5. Receiving objects</h2>
      <p>
        Since 2024, Sui supports transferring an object to another object. The receiver
        does not automatically pick it up. Instead, it gets a{" "}
        <code>Receiving&lt;T&gt;</code> ticket that the receiver's defining module can
        redeem.
      </p>

      <CodeBlock
        lang="move"
        code={`use sui::transfer::{Self, Receiving};

public fun collect_reward<T: key + store>(
    vault: &mut Vault,
    reward: Receiving<T>,
): T {
    // only this module can decide what to do with a reward sent to a vault
    transfer::receive(&mut vault.id, reward)
}`}
      />

      <p>
        This is the foundation of the "send to object" pattern that powers accumulators,
        escrow vaults, and orderbook payouts.
      </p>

      <ObjectLifecycle locale="en" />

      <h2>6. Deletion and the storage rebate</h2>
      <p>
        Deleting an object is a two-step dance. Destructure the struct, then call{" "}
        <code>object::delete</code> on the UID. The runtime sees the delete, removes the
        object from state, and adds its <Chip mono>storage_rebate</Chip> to the
        transaction's rebate bucket, which flows back to the gas coin (see{" "}
        <a href="/en/gas-fee-explained">Gas</a>).
      </p>

      <CodeBlock
        lang="move"
        code={`public fun destroy(sword: Sword) {
    let Sword { id, damage: _, durability: _ } = sword;
    object::delete(id);
}`}
      />

      <h2>7. What this changes about how you write contracts</h2>

      <ul>
        <li>
          <strong>Concurrency for free.</strong> Two owned objects in two transactions
          never conflict. The runtime executes them on different cores.
        </li>
        <li>
          <strong>No reentrancy.</strong> There are no fallback functions, no
          cross-contract calls during a single Move call. The PTB choreographer lives in
          the wallet, not the contract.
        </li>
        <li>
          <strong>Storage is a real resource.</strong> Every object you mint locks up
          storage cost. Every object you delete refunds it. Designs that hoard state are
          punished by the rebate accounting.
        </li>
        <li>
          <strong>Composition by passing values.</strong> Modules expose primitives, and
          the wallet's PTB chains them. Your contract does not hold reentrant locks
          because it does not call out.
        </li>
      </ul>

      <Callout variant="good" locale="en" title="Recap">
        Objects have identity, version, owner, and type. Owned objects are the fast path,
        shared go through Mysticeti, immutable are permanently read-only, wrapped and
        dynamic live inside parents. The defining module governs what can happen to them.
      </Callout>
    </PageShell>
  );
}
