import { PageShell } from "@/components/page-shell";
import { CodeBlock } from "@/components/code-block";
import { Callout } from "@/components/callout";
import { Chip } from "@/components/chip";
import { PtbBuilder } from "@/components/diagram/ptb-builder";
import { PtbResultFlow } from "@/components/diagram/ptb-result-flow";
import type { Locale } from "@/i18n/locale";

const slug = "/move-deep-dive-2";

export function MoveDeepDive2Article({ locale }: { locale: Locale }) {
  if (locale === "ko") {
    return (
      <PageShell
        locale="ko"
        slug={slug}
        kicker="07화, Move"
        title="Move 심화 2편, PTB와 동적 필드, 핫포테이토"
        reading="13분"
        intro={
          <>
            Sui에서는 지갑이 안무가입니다. Programmable Transaction Block은 클라이언트
            쪽에서 Move 호출들을 엮어 주고, 각 호출의 출력이 다음 호출로 흘러 들어갑니다.
            동적 필드와 핫포테이토 패턴까지 합쳐지면, Sui의 조립 모델은 우리가 아는 ABI
            기반 cross-contract 호출과는 전혀 다르게 생깁니다.
          </>
        }
      >
        <PtbBuilder locale="ko" />

        <h2>1. PTB 해부</h2>
        <p>
          PTB는 <em>명령(command)</em>들의 리스트와 <em>입력</em>들의 리스트로 이루어져
          있습니다. 각 명령은 리터럴 값, 객체 참조, 또는 앞 명령의 결과를 받을 수 있습니다.
          오늘 명령은 다섯 가지입니다.
        </p>

        <div className="not-prose my-6 grid grid-cols-1 sm:grid-cols-2 gap-3">
          <CmdCard name="MoveCall"        desc="target::module::function을 주어진 인수로 호출한다. 함수의 반환값들을 이름이 붙은 결과로 돌려준다." />
          <CmdCard name="TransferObjects" desc="객체들을 주소로 옮긴다. 객체는 store를 가지거나, 호출자 패키지에서 정의된 것이어야 한다." />
          <CmdCard name="SplitCoins"      desc="기존 코인에서 새 코인을 떼어낸다. 각 금액이 새 Coin<T> 결과를 만든다." />
          <CmdCard name="MergeCoins"      desc="여러 코인을 하나로 합친다. 큰 스왑 전에 자투리를 모을 때 유용." />
          <CmdCard name="MakeMoveVec"     desc="결과/객체 리스트로 vector를 만든다. MoveCall에 가변 크기 리스트를 넘길 때 쓴다." />
          <CmdCard name="Publish/Upgrade" desc="패키지를 새로 깔거나 올리는 특수 명령. 배포 챕터 참조." />
        </div>

        <h2>2. 조립은 왜 지갑이 책임지나</h2>
        <p>
          이더리움에서는 어떤 컨트랙트와 조립하고 싶으면, 직접 호출하거나(재진입 위험) 또는
          사용자에게 먼저 자금을 보내라고 하거나(UX 위험) 둘 중 하나입니다. Sui의 PTB는 그
          교환을 없앱니다. 지갑이 파이프라인 전체를 짜고, 한 번 서명하고, 검증자가 원자적으로
          실행합니다. 컨트랙트끼리 서로를 알 필요가 없습니다.
        </p>

        <p>대표 예: 플래시론 컨트랙트 없는 플래시론.</p>

        <CodeBlock
          lang="typescript"
          filename="flash-arb.ts"
          code={`const tx = new Transaction();

// 1. lend::pool에서 USDC 1 000 빌리기
const [usdc, hot] = tx.moveCall({
  target: "0xlend::pool::borrow",
  typeArguments: ["0x…::usdc::USDC"],
  arguments: [tx.object(POOL), tx.pure.u64(1_000_000_000n)],
});

// 2. DEX A에서 스왑
const sui = tx.moveCall({ target: "0xdexA::pool::swap", arguments: [usdc, …] });

// 3. DEX B에서 더 좋은 시세로 USDC로 되돌리기
const usdc2 = tx.moveCall({ target: "0xdexB::pool::swap", arguments: [sui, …] });

// 4. 대출 상환. 핫포테이토를 같은 풀에 넘긴다
tx.moveCall({
  target: "0xlend::pool::repay",
  arguments: [tx.object(POOL), usdc2, hot],
});`}
        />

        <p>
          <code>hot</code>이 핵심입니다. <code>borrow</code>의 반환값인데 <code>drop</code>
          능력이 없습니다. 이걸 소비하는 함수를 부르지 않으면 PTB가 타입 검사에서 실패합니다.
          이게 핫포테이토 패턴입니다.
        </p>

        <PtbResultFlow locale="ko" />

        <h2>3. 핫포테이토 패턴</h2>
        <p>
          핫포테이토는 능력이 하나도 없는 구조체입니다. Move 타입 시스템이 보장합니다.
          만들어 낸 순간 반드시 그것을 소비하는 함수로 넘겨야 합니다. 떨굴 수도, 저장할
          수도, 벡터에 담아 잊을 수도 없습니다. 그걸 소비하는 함수를 호출하거나, 트랜잭션이
          타입 검사를 통과하지 못하거나.
        </p>

        <CodeBlock
          lang="move"
          code={`public struct Loan { amount: u64 }   // 능력 없음 → 핫포테이토

public fun borrow(pool: &mut Pool, amount: u64): (Coin<USDC>, Loan) {
    let coin = balance::split(&mut pool.reserves, amount);
    (coin::from_balance(coin, ctx), Loan { amount })
}

public fun repay(pool: &mut Pool, coin: Coin<USDC>, loan: Loan) {
    let Loan { amount } = loan;                    // 구조 분해
    assert!(coin::value(&coin) >= amount, ETooLittle);
    balance::join(&mut pool.reserves, coin::into_balance(coin));
}`}
        />

        <Callout variant="key" locale="ko">
          핫포테이토는 ‘끝에 finalize() 잊지 말기’ 같은 런타임 체크를 컴파일 타임 불변식으로
          바꿔 줍니다. 배포 챕터의 <code>UpgradeReceipt</code>도 같은 패턴입니다.
        </Callout>

        <h2>4. 동적 필드</h2>
        <p>
          가끔은 자식 집합이 가변 개수인 부모 객체가 필요합니다. NFT 컬렉션 안의 NFT들,
          유저 프로필에 달린 업적들, 오더북의 틱맵 같은 거요. 작은 N에서는 <code>vector</code>도
          되지만 병렬성을 잃습니다(어느 한 칸을 고치려 해도 전체가 직렬화). Sui는 이걸{" "}
          <strong>동적 필드</strong>로 해결합니다. 객체의 <code>UID</code>에 런타임에서
          붙이는 key/value 엔트리입니다.
        </p>

        <CodeBlock
          lang="move"
          code={`use sui::dynamic_field as df;
use sui::dynamic_object_field as dof;

// 어떤 값이든 key로 저장
public fun set<V: store>(parent: &mut UID, key: vector<u8>, value: V) {
    df::add(parent, key, value);
}

// dof는 자식의 identity를 유지한다(그 자식은 자기 ObjectID를 가진 채 부모에 마운트)
public fun attach_nft(parent: &mut UID, nft: Nft) {
    dof::add(parent, b"nft", nft);
}

public fun take_nft(parent: &mut UID): Nft {
    dof::remove(parent, b"nft")
}`}
        />

        <p>두 변종이 중요합니다.</p>
        <ul>
          <li>
            <strong>Dynamic field</strong>: 값이 부모 안에 산다. 최상위 ID가 없다. 싸고,
            그 값이 개념상 부모의 일부일 때 좋다.
          </li>
          <li>
            <strong>Dynamic object field</strong>: 값이 자기 ObjectID를 유지한다. 부모에
            ‘마운트’된 객체. 약간 더 비싸지만, 그 자식은 익스플로러에서 그대로 보인다.
          </li>
        </ul>

        <Callout variant="info" locale="ko">
          동적 필드가 Sui식의 <code>mapping</code>입니다. 입자 크기가 다릅니다. 동적 필드의
          각 엔트리가 자기만의 상태와 version을 가지므로, 같은 부모의 다른 key를 건드리는
          두 트랜잭션은 부모 구조체 전체를 직렬화할 필요가 없습니다.
        </Callout>

        <h2>5. Witness, 타입 시스템 수준의 권한</h2>
        <p>
          <em>witness</em>는 ‘이 값을 들고 있다는 사실 자체가 권한 증명’으로 타입 시스템이
          취급해 주는 값입니다. 배포 챕터의 OTW가 한 예시. 모듈 범위 권한을 위한{" "}
          <em>일반</em> witness도 있습니다.
        </p>

        <CodeBlock
          lang="move"
          code={`public struct AdminWitness has drop {}

public(package) fun create_admin_witness(): AdminWitness {
    AdminWitness {}   // 이 패키지만 구성할 수 있다
}

public fun privileged_op<T>(_: AdminWitness, …) {
    // AdminWitness가 있어야만 호출 가능. 다른 모듈은 부르지 못함.
}`}
        />

        <p>
          witness 덕에 Move에서 ‘런타임 체크 없는 접근 제어’를 만들 수 있습니다. 그 witness를
          만들 수 없으면 함수를 부를 수 없고, 그 witness를 만드는 건 특정 모듈 코드만
          허용됩니다.
        </p>

        <h2>6. Display, 지갑에 어떻게 그릴지 알려 주기</h2>
        <p>
          Sui의 <code>display::Display&lt;T&gt;</code>는 어떤 NFT 타입의 필드들을 표시
          메타데이터(name, image_url, description)에 템플릿 문법으로 매핑하는 발행 객체입니다.
          지갑, 마켓플레이스, 익스플로러가 추측하지 않고 여기서 읽어 갑니다.
        </p>

        <CodeBlock
          lang="move"
          code={`use sui::display;

public fun setup_display(pub: &Publisher, ctx: &mut TxContext) {
    let mut d = display::new_with_fields<Sword>(
        pub,
        vector[
            b"name".to_string(),
            b"image_url".to_string(),
            b"description".to_string(),
        ],
        vector[
            b"Sword #{id}".to_string(),
            b"https://cdn.x/{kind}.png".to_string(),
            b"{damage} damage, {durability} durability".to_string(),
        ],
        ctx,
    );
    display::update_version(&mut d);
    transfer::public_transfer(d, ctx.sender());
}`}
        />

        <h2>7. 다 합치면</h2>
        <p>
          요즘 Sui dApp의 모습. 지갑이 여러 패키지의 프리미티브 함수들을 호출하는 PTB를
          짜고, 각 함수는 타입이 있는 값을 소비/생산합니다. 동적 필드가 큰 상태 그래프를
          병렬-친화적으로 유지합니다. 핫포테이토가 모듈 경계를 가로지르는 프로토콜 불변식을
          강제합니다. witness가 민감한 작업을 특정 패키지로 한정합니다. 전체가 한 번에
          실행되거나, 전혀 실행되지 않거나.
        </p>

        <Callout variant="good" locale="ko" title="요약">
          PTB가 Move 호출을 컨트랙트가 아니라 지갑에서 조립합니다. 핫포테이토는 프로토콜
          불변식을 타입 오류로 바꾸고, 동적 필드는 부모 직렬화 없는 mapping을 제공하고,
          witness는 위조할 수 없는 권한입니다. 전부 타입 차원에서 확인됩니다.
        </Callout>
      </PageShell>
    );
  }

  return (
    <PageShell
      locale="en"
      slug={slug}
      kicker="Chapter 07, Move"
      title="Move Deep Dive II, PTBs, dynamic fields, and hot potatoes"
      reading="13 min"
      intro={
        <>
          On Sui, the wallet is the choreographer. A Programmable Transaction Block strings
          Move calls together at the client side, passing each call's outputs into the
          next. Combined with dynamic fields and the hot potato pattern, this gives Sui a
          composition model that looks nothing like ABI-based cross-contract calls.
        </>
      }
    >
      <PtbBuilder locale="en" />

      <h2>1. The PTB anatomy</h2>
      <p>
        A PTB is a list of <em>commands</em> plus a list of <em>inputs</em>. Each command
        may take inputs (literal values, object references) or the result of an earlier
        command. There are five commands today.
      </p>

      <div className="not-prose my-6 grid grid-cols-1 sm:grid-cols-2 gap-3">
        <CmdCard name="MoveCall"        desc="Invoke target::module::function with the given arguments. Returns the function's return values as nameable results." />
        <CmdCard name="TransferObjects" desc="Move objects to an address. The objects must have store, or be defined by the caller's package." />
        <CmdCard name="SplitCoins"      desc="Split off new coins from an existing coin. Each amount produces a fresh Coin<T> result." />
        <CmdCard name="MergeCoins"      desc="Consume a list of coins into a single one. Useful for collecting dust before a big swap." />
        <CmdCard name="MakeMoveVec"     desc="Build a vector from a list of results or objects. Lets you pass a dynamically-sized list to a MoveCall." />
        <CmdCard name="Publish/Upgrade" desc="Special commands for installing or upgrading a package. Covered in Deploy." />
      </div>

      <h2>2. Why composition lives in the wallet</h2>
      <p>
        On Ethereum, a contract that wants to compose with another either calls it directly
        (reentrancy hazards) or asks the user to send the funds first (UX hazards). Sui's
        PTB removes that tradeoff. The wallet builds the whole pipeline, signs once, and
        validators execute atomically. Contracts do not need to know about each other to
        be composed.
      </p>

      <p>A canonical example: flash-loan with no flash-loan contract.</p>

      <CodeBlock
        lang="typescript"
        filename="flash-arb.ts"
        code={`const tx = new Transaction();

// 1. borrow 1 000 USDC from lend::pool
const [usdc, hot] = tx.moveCall({
  target: "0xlend::pool::borrow",
  typeArguments: ["0x…::usdc::USDC"],
  arguments: [tx.object(POOL), tx.pure.u64(1_000_000_000n)],
});

// 2. swap on DEX A
const sui = tx.moveCall({ target: "0xdexA::pool::swap", arguments: [usdc, …] });

// 3. swap on DEX B back to USDC at a better price
const usdc2 = tx.moveCall({ target: "0xdexB::pool::swap", arguments: [sui, …] });

// 4. repay the loan, passing the hot potato to the same pool
tx.moveCall({
  target: "0xlend::pool::repay",
  arguments: [tx.object(POOL), usdc2, hot],
});`}
      />

      <p>
        Note <code>hot</code>. A return value from <code>borrow</code> with no
        <code> drop</code> ability. The PTB will not type-check if you forget to consume
        it. That is the hot potato pattern.
      </p>

      <PtbResultFlow locale="en" />

      <h2>3. The hot potato pattern</h2>
      <p>
        A hot potato is a struct with no abilities. The Move type system guarantees that
        once produced it must be passed into another function that consumes it. There is
        no way to drop it, store it, or put it in a vector and forget about it. Either you
        call the function that takes it, or your transaction fails to type-check.
      </p>

      <CodeBlock
        lang="move"
        code={`public struct Loan { amount: u64 }   // no abilities, hot potato

public fun borrow(pool: &mut Pool, amount: u64): (Coin<USDC>, Loan) {
    let coin = balance::split(&mut pool.reserves, amount);
    (coin::from_balance(coin, ctx), Loan { amount })
}

public fun repay(pool: &mut Pool, coin: Coin<USDC>, loan: Loan) {
    let Loan { amount } = loan;                    // destructure
    assert!(coin::value(&coin) >= amount, ETooLittle);
    balance::join(&mut pool.reserves, coin::into_balance(coin));
}`}
      />

      <Callout variant="key" locale="en">
        Hot potatoes shift control flow guarantees from runtime checks ("remember to call
        finalize() at the end") to compile-time invariants. The <code>UpgradeReceipt</code>
        from the publish chapter is the same pattern.
      </Callout>

      <h2>4. Dynamic fields</h2>
      <p>
        Sometimes you want a parent object with an open-ended set of children. An NFT
        collection's individual NFTs, a user profile's attached achievements, an
        orderbook's tick map. Storing them in a <code>vector</code> works for small N but
        loses parallelism, since any edit forces serialization. Sui solves this with
        <strong> dynamic fields</strong>. Key/value entries attached to an object's
        <code> UID</code> at runtime.
      </p>

      <CodeBlock
        lang="move"
        code={`use sui::dynamic_field as df;
use sui::dynamic_object_field as dof;

// store any value under a key
public fun set<V: store>(parent: &mut UID, key: vector<u8>, value: V) {
    df::add(parent, key, value);
}

// dof preserves the child's identity (it still has its own ObjectID)
public fun attach_nft(parent: &mut UID, nft: Nft) {
    dof::add(parent, b"nft", nft);
}

public fun take_nft(parent: &mut UID): Nft {
    dof::remove(parent, b"nft")
}`}
      />

      <p>Two variants matter.</p>
      <ul>
        <li>
          <strong>Dynamic field</strong>. The value lives inside the parent. It has no
          top-level ID. Cheap, ideal for state that conceptually belongs to the parent.
        </li>
        <li>
          <strong>Dynamic object field</strong>. The value keeps its own ObjectID. It is
          an object that is "mounted" under the parent. Slightly more expensive, but the
          child is still a real object that explorers can show.
        </li>
      </ul>

      <Callout variant="info" locale="en">
        Dynamic fields are the Sui-native answer to Ethereum's <code>mapping</code>. The
        difference is granularity. Each dynamic field entry is its own piece of state with
        its own version, so two transactions touching different keys of the same parent
        do not have to serialize the entire parent struct.
      </Callout>

      <h2>5. Witnesses, type-system-level permissions</h2>
      <p>
        A <em>witness</em> is a value the type system treats as proof that the holder is
        allowed to do something. The one-time witness from the publish chapter is one
        example. There are also <em>generic</em> witnesses for module-scoped permissions.
      </p>

      <CodeBlock
        lang="move"
        code={`public struct AdminWitness has drop {}

public(package) fun create_admin_witness(): AdminWitness {
    AdminWitness {}   // only this package can construct one
}

public fun privileged_op<T>(_: AdminWitness, …) {
    // gated by the existence of an AdminWitness; no other module can call
}`}
      />

      <p>
        Witnesses give Move the ergonomic equivalent of access modifiers without a runtime
        check. You cannot call the function if you cannot produce the witness, and only
        specific module code is allowed to produce it.
      </p>

      <h2>6. Display, telling wallets how to render an object</h2>
      <p>
        Sui's <code>display::Display&lt;T&gt;</code> is a published object that maps an NFT
        type's fields to display metadata (name, image_url, description) via a templating
        syntax. Wallets, marketplaces, and explorers read it instead of guessing.
      </p>

      <CodeBlock
        lang="move"
        code={`use sui::display;

public fun setup_display(pub: &Publisher, ctx: &mut TxContext) {
    let mut d = display::new_with_fields<Sword>(
        pub,
        vector[
            b"name".to_string(),
            b"image_url".to_string(),
            b"description".to_string(),
        ],
        vector[
            b"Sword #{id}".to_string(),
            b"https://cdn.x/{kind}.png".to_string(),
            b"{damage} damage, {durability} durability".to_string(),
        ],
        ctx,
    );
    display::update_version(&mut d);
    transfer::public_transfer(d, ctx.sender());
}`}
      />

      <h2>7. Putting it together</h2>
      <p>
        A modern Sui dApp looks like this. A wallet builds a PTB that calls primitive
        functions in several packages, each function consuming and producing typed values.
        Dynamic fields keep large state graphs parallel-friendly. Hot potatoes enforce
        protocol-level invariants across module boundaries. Witnesses scope sensitive
        operations to specific packages. The whole thing executes atomically or not at all.
      </p>

      <Callout variant="good" locale="en" title="Recap">
        PTBs compose Move calls in the wallet, not the contract. Hot potatoes turn
        protocol invariants into type errors. Dynamic fields give you mappings without
        serializing the parent. Witnesses are permissions you cannot forge. Everything is
        checked at the type level.
      </Callout>
    </PageShell>
  );
}

function CmdCard({ name, desc }: { name: string; desc: string }) {
  return (
    <div className="rounded-lg border border-line bg-surface-soft p-4">
      <Chip tone="accent">{name}</Chip>
      <p className="text-sm text-muted leading-relaxed mt-2">{desc}</p>
    </div>
  );
}
