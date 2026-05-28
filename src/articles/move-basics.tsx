import { PageShell } from "@/components/page-shell";
import { CodeBlock } from "@/components/code-block";
import { Callout } from "@/components/callout";
import { Chip } from "@/components/chip";
import { AbilityMatrix } from "@/components/diagram/ability-matrix";
import type { Locale } from "@/i18n/locale";

const slug = "/move-basics";

export function MoveBasicsArticle({ locale }: { locale: Locale }) {
  if (locale === "ko") {
    return (
      <PageShell
        locale="ko"
        slug={slug}
        kicker="05화, Move"
        title="Move 기초"
        reading="12분"
        intro={
          <>
            Move는 ‘디지털 리소스를 위한 프로그래밍 언어가 있다면 어떻게 생겼을까’라는 질문에서
            출발한, 엄격한 정적 타입 언어입니다. 그 답으로 선형 타입, 명시적 능력(ability),
            그리고 상태를 공유하지 않는 모듈이 등장했습니다. 이 챕터는 매일 만지게 될
            언어 부분들만 추려서 한 바퀴 돕니다.
          </>
        }
      >
        <h2>1. 모듈이 기본 단위</h2>
        <p>
          Move의 모든 것은 <Chip mono>module</Chip> 안에 들어 있고, 모듈은 패키지 안에
          들어 있습니다. 모듈이 자기 타입을 소유합니다. <code>my_package::foo</code> 안의
          코드만 <code>foo::Cup</code>을 생성하거나 구조 분해할 수 있습니다. 전역 상태는
          없습니다. 모든 값은 스택 위에 있거나, 어떤 객체가 들고 있는 구조체 안에 있거나
          입니다.
        </p>

        <CodeBlock
          lang="move"
          filename="sources/cup.move"
          code={`module my_package::cup {
    use sui::object::{Self, UID};
    use sui::tx_context::TxContext;
    use sui::transfer;

    public struct Cup<phantom T> has key, store {
        id: UID,
        volume_ml: u64,
    }

    public fun new<T>(volume_ml: u64, ctx: &mut TxContext): Cup<T> {
        Cup { id: object::new(ctx), volume_ml }
    }

    public fun pour<T>(cup: &mut Cup<T>, ml: u64) {
        assert!(cup.volume_ml >= ml, EEmpty);
        cup.volume_ml = cup.volume_ml - ml;
    }

    public fun smash<T>(cup: Cup<T>) {
        let Cup { id, volume_ml: _ } = cup;
        object::delete(id);
    }

    const EEmpty: u64 = 0;
}`}
        />

        <p>
          이미 세 가지 패턴이 보입니다. 공개 함수는 모두 소유 값, 참조, 또는 가변 참조 중
          하나를 받습니다. <Chip mono>UID</Chip>를 가진 구조체는 <code>key</code> 능력을
          가져서 ‘런타임이 추적하는 객체’가 됩니다. 그리고 <code>smash</code>는 구조를
          분해한 뒤 명시적으로 <code>UID</code>를 삭제합니다. Move는 리소스를 슬쩍 떨구는
          것을 허용하지 않거든요.
        </p>

        <h2>2. 능력(ability), 타입의 네 가지 스위치</h2>
        <p>
          Move의 모든 타입은 <em>능력</em>의 집합을 가집니다. 컴파일러는 타입이 어떤
          능력을 가졌느냐를 보고 그 타입으로 무엇을 할 수 있는지 결정합니다.
        </p>

        <AbilityMatrix locale="ko" />

        <div className="not-prose my-6 grid grid-cols-2 gap-3">
          <Ability name="copy" desc="값을 암묵적으로 복제할 수 있다. 숫자, bool, 주소는 copy. 리소스는 절대 아니다." />
          <Ability name="drop" desc="명시적 destructure 없이 버려도 된다. 없으면 반드시 명시적으로 파괴해야 한다." />
          <Ability name="store" desc="다른 구조체의 필드 안에 저장 가능. 또는 key 객체의 일부로 주소에 보낼 수 있다." />
          <Ability name="key" desc="최상위 객체. UID를 갖고 전역 주소를 가진다." />
        </div>

        <p>이 넷이 묶여 Move의 표준 타입 부류가 됩니다.</p>

        <ul>
          <li><Chip mono>has key, store</Chip>: 양도 가능한 온체인 객체(가장 흔함).</li>
          <li><Chip mono>has store</Chip>: 부모 객체 안에 사는, 독립 identity가 없는 값.</li>
          <li><Chip mono>has drop</Chip>: witness, 이벤트, 일회용 핸들.</li>
          <li><em>아무 능력 없음</em>: 핫포테이토(<a href="/move-deep-dive-2">심화 2편</a>).</li>
        </ul>

        <Callout variant="key" locale="ko">
          Move의 안전성은 이 4비트에서 옵니다. 컴파일러는 비-<code>drop</code> 값을 떨어뜨리는
          경로, 비-<code>copy</code> 값을 복제하는 경로, 비-<code>store</code> 값을 다른
          구조체에 저장하는 경로를 전부 거절합니다. 다른 스마트 컨트랙트 언어에서 흔한 버그
          상당수가, Move에서는 아예 표현 자체가 안 됩니다.
        </Callout>

        <h2>3. 참조, 차용, 그리고 동적 디스패치의 부재</h2>
        <p>
          함수는 <code>T</code>, <code>&amp;T</code>, <code>&amp;mut T</code>를 받을 수
          있습니다. 다형성 디스패치가 없습니다. 호출은 컴파일 타임에 결정됩니다. 일급
          함수, 클로저, 콜백도 없습니다. Move의 프로그램 그래프 전체가 정적 DAG입니다.
        </p>

        <CodeBlock
          lang="move"
          code={`public fun describe(cup: &Cup<Coffee>): u64 {
    cup.volume_ml  // 읽기 차용, 소비 없음
}

public fun refill(cup: &mut Cup<Coffee>, ml: u64) {
    cup.volume_ml = cup.volume_ml + ml;
}

public fun consume(cup: Cup<Coffee>): u64 {
    let Cup { id, volume_ml } = cup;
    object::delete(id);
    volume_ml      // u64는 copy + drop이라 그냥 반환 가능
}`}
        />

        <h2>4. 기본 타입</h2>
        <p>
          Move는 부호 없는 정수(<code>u8</code>, <code>u16</code>, <code>u32</code>,{" "}
          <code>u64</code>, <code>u128</code>, <code>u256</code>), <code>bool</code>,
          <code> address</code>(32바이트), <code>vector&lt;T&gt;</code>를 가집니다. 부동소수도,
          언어 차원의 문자열도 없습니다(Sui 표준 라이브러리의{" "}
          <code>std::string::String</code>은 <code>vector&lt;u8&gt;</code>의 얇은 래퍼).
        </p>
        <p>
          산술은 기본적으로 <strong>오버플로 시 abort</strong> 입니다. ‘wrapping’ 동작이나
          조용한 절단(truncation)은 없습니다. 입력이 경계 안이라는 걸 증명하거나,
          체크된 helper를 쓰거나 둘 중 하나입니다.
        </p>

        <h2>5. 제네릭</h2>
        <p>
          Move의 제네릭은 Rust처럼 컴파일 타임에 단형화됩니다. public 타입은 type 파라미터와
          phantom 파라미터를 받을 수 있습니다.
        </p>

        <CodeBlock
          lang="move"
          code={`public struct Coin<phantom T> has key, store {
    id: UID,
    balance: Balance<T>,
}

public struct USDC has drop {}
public struct SUI  has drop {}

// 타입 수준에서 다른 두 타입, 같은 바이트코드
type USDCCoin = Coin<USDC>;
type SUICoin  = Coin<SUI>;`}
        />

        <p>
          <Chip mono>phantom</Chip>은 ‘이 타입 파라미터는 타입을 구분하는 용도지 필드에는
          안 나타난다’는 뜻입니다. 그래서 Coin 타입이 런타임에서는 액면을 저장하지
          않으면서도 액면별로 구분되는 거죠.
        </p>

        <h2>6. 에러와 abort</h2>
        <p>
          Move의 실패 양식은 하나입니다. <code>abort &lt;code&gt;</code>. throw/catch 블록도
          없고, 언어 차원의 <code>Result</code>도 없고(구조체로 만들 수는 있음), 실패 시
          부분 상태도 없습니다. Move 호출이 abort하면 그 PTB 전체가 롤백됩니다.
        </p>

        <CodeBlock
          lang="move"
          code={`const ENotOwner: u64 = 1;
const EInsufficient: u64 = 2;

public fun withdraw(cap: &OwnerCap, vault: &mut Vault, amount: u64): Coin<SUI> {
    assert!(cap.vault_id == object::id(vault), ENotOwner);
    assert!(vault.balance.value() >= amount, EInsufficient);
    coin::take(&mut vault.balance, amount, ctx)
}`}
        />

        <h2>7. 이벤트</h2>
        <p>
          이벤트는 <code>sui::event::emit</code>로 발행합니다. <code>TransactionEffects</code>에
          담겨 풀노드가 인덱싱하지만, 모듈 간 통신을 위한 Move 런타임 기능은 아닙니다.
          오프체인 관찰 용도로만 쓰세요.
        </p>

        <CodeBlock
          lang="move"
          code={`public struct CupSmashed has copy, drop {
    owner: address,
    volume_ml: u64,
}

public fun smash<T>(cup: Cup<T>, ctx: &TxContext) {
    let Cup { id, volume_ml } = cup;
    sui::event::emit(CupSmashed { owner: ctx.sender(), volume_ml });
    object::delete(id);
}`}
        />

        <h2>8. 테스트</h2>
        <p>
          Move는 내장 단위 테스트 프레임워크를 가지고 있습니다. 테스트는 소스 옆에서 Move로
          쓰고, 테스트 주소를 만들고 <code>TxContext</code>를 흉내내는 시뮬레이션 런타임에
          대고 실행됩니다.
        </p>

        <CodeBlock
          lang="move"
          filename="tests/cup_tests.move"
          code={`#[test_only]
module my_package::cup_tests {
    use sui::test_scenario;
    use my_package::cup;

    #[test]
    fun can_pour_and_smash() {
        let mut scenario = test_scenario::begin(@0xa11ce);
        let ctx = scenario.ctx();

        let mut c = cup::new<my_package::cup::Coffee>(250, ctx);
        cup::pour(&mut c, 100);
        assert!(cup::volume_ml(&c) == 150, 0);
        cup::smash(c);

        scenario.end();
    }
}`}
        />

        <Callout variant="good" locale="ko" title="요약">
          모듈이 타입을 소유합니다. 능력이 값으로 할 수 있는 일을 정합니다. <code>key</code>,
          <code> store</code>, <code>copy</code>, <code>drop</code>. 동적 디스패치도, 암묵적
          drop도, 조용한 오버플로도 없습니다. 모든 것을 정적으로 체크하니, 의도하지 않은
          것은 컴파일조차 되지 않습니다.
        </Callout>
      </PageShell>
    );
  }

  return (
    <PageShell
      locale="en"
      slug={slug}
      kicker="Chapter 05, Move"
      title="Move basics"
      reading="12 min"
      intro={
        <>
          Move is a strict, statically-typed language built around one question: what would
          a programming language for digital resources look like? Its answer is linear
          types, explicit abilities, and modules that do not share state. This chapter
          walks the parts of the language you touch every day.
        </>
      }
    >
      <h2>1. Modules are the unit</h2>
      <p>
        Everything in Move lives inside a <Chip mono>module</Chip>, which lives inside a
        package. A module owns its types. Only code inside <code>my_package::foo</code> can
        construct or destructure a <code>foo::Cup</code>. There is no global state. Every
        value either sits on the stack or inside a struct held by some object.
      </p>

      <CodeBlock
        lang="move"
        filename="sources/cup.move"
        code={`module my_package::cup {
    use sui::object::{Self, UID};
    use sui::tx_context::TxContext;
    use sui::transfer;

    public struct Cup<phantom T> has key, store {
        id: UID,
        volume_ml: u64,
    }

    public fun new<T>(volume_ml: u64, ctx: &mut TxContext): Cup<T> {
        Cup { id: object::new(ctx), volume_ml }
    }

    public fun pour<T>(cup: &mut Cup<T>, ml: u64) {
        assert!(cup.volume_ml >= ml, EEmpty);
        cup.volume_ml = cup.volume_ml - ml;
    }

    public fun smash<T>(cup: Cup<T>) {
        let Cup { id, volume_ml: _ } = cup;
        object::delete(id);
    }

    const EEmpty: u64 = 0;
}`}
      />

      <p>
        Three patterns are already visible. Every public function takes either an owned
        value, a reference, or a mutable reference. Structs that hold a
        <Chip mono> UID</Chip> have the <code>key</code> ability, marking them as "objects"
        the runtime tracks. And <code>smash</code> destructures the struct and explicitly
        deletes the UID, because Move forbids dropping a resource implicitly.
      </p>

      <h2>2. Abilities, the four switches on a type</h2>
      <p>
        Every Move type has a set of <em>abilities</em>. The compiler decides what you can
        do with the type based on which ones it has.
      </p>

      <AbilityMatrix locale="en" />

      <div className="not-prose my-6 grid grid-cols-2 gap-3">
        <Ability name="copy" desc="The value can be duplicated implicitly. Numbers, bools, addresses are copy. Resources never are." />
        <Ability name="drop" desc="The value can be discarded without explicit destructuring. Without drop, you must explicitly destroy it." />
        <Ability name="store" desc="The value can be stored inside another struct's field, or sent to an address as part of a key-able object." />
        <Ability name="key"  desc="The value is a top-level object. It has a UID and lives at a global address." />
      </div>

      <p>These four combine into the canonical type classes of Move.</p>

      <ul>
        <li><Chip mono>has key, store</Chip>, a transferable on-chain object (the default).</li>
        <li><Chip mono>has store</Chip>, a value that lives inside a parent object but has no independent identity.</li>
        <li><Chip mono>has drop</Chip>, a witness, an event, an ephemeral handle.</li>
        <li><em>no abilities</em>, a hot potato (see <a href="/en/move-deep-dive-2">Deep Dive II</a>).</li>
      </ul>

      <Callout variant="key" locale="en">
        Move's safety comes from these four bits. The compiler refuses to compile any code
        path that would discard a non-<code>drop</code> value, copy a non-<code>copy</code>
        one, or store a non-<code>store</code> inside another struct. Many bugs that exist
        in other smart-contract languages cannot be expressed in Move at all.
      </Callout>

      <h2>3. References, borrowing, and the absence of dynamic dispatch</h2>
      <p>
        A function can take <code>T</code>, <code>&amp;T</code>, or <code>&amp;mut T</code>.
        There is no polymorphic dispatch. Calls are resolved at compile time. There are no
        first-class functions, no closures, no callbacks. Move's entire program graph is a
        static DAG.
      </p>

      <CodeBlock
        lang="move"
        code={`public fun describe(cup: &Cup<Coffee>): u64 {
    cup.volume_ml  // borrow read-only, no consume
}

public fun refill(cup: &mut Cup<Coffee>, ml: u64) {
    cup.volume_ml = cup.volume_ml + ml;
}

public fun consume(cup: Cup<Coffee>): u64 {
    let Cup { id, volume_ml } = cup;
    object::delete(id);
    volume_ml      // returning u64 (which is copy + drop)
}`}
      />

      <h2>4. Primitive types</h2>
      <p>
        Move has unsigned integers (<code>u8</code>, <code>u16</code>, <code>u32</code>,{" "}
        <code>u64</code>, <code>u128</code>, <code>u256</code>), <code>bool</code>,
        <code> address</code> (32 bytes), and <code>vector&lt;T&gt;</code>. No floats and no
        string type at the language level (Sui's stdlib provides{" "}
        <code>std::string::String</code>, which is a thin wrapper around
        <code> vector&lt;u8&gt;</code>).
      </p>
      <p>
        Arithmetic <strong>aborts on overflow</strong> by default. There is no wrapping
        behavior and no silent truncation. You either prove your inputs are bounded or
        use a checked helper.
      </p>

      <h2>5. Generics</h2>
      <p>
        Generics in Move are monomorphized at compile time, like Rust. A public type can
        take type parameters and phantom parameters.
      </p>

      <CodeBlock
        lang="move"
        code={`public struct Coin<phantom T> has key, store {
    id: UID,
    balance: Balance<T>,
}

public struct USDC has drop {}
public struct SUI  has drop {}

// two distinct types at the type level, same bytecode
type USDCCoin = Coin<USDC>;
type SUICoin  = Coin<SUI>;`}
      />

      <p>
        <Chip mono>phantom</Chip> means "this type parameter is used to distinguish types
        but never appears in a field". That is how the Coin type is generic over its
        denomination without storing the denomination at runtime.
      </p>

      <h2>6. Errors and abort</h2>
      <p>
        Move has a single failure mode, <code>abort &lt;code&gt;</code>. There are no
        try/catch blocks, no <code>Result</code> in the language (you can build one with
        structs), and no partial state on failure. When a Move call aborts, the entire
        enclosing PTB rolls back.
      </p>

      <CodeBlock
        lang="move"
        code={`const ENotOwner: u64 = 1;
const EInsufficient: u64 = 2;

public fun withdraw(cap: &OwnerCap, vault: &mut Vault, amount: u64): Coin<SUI> {
    assert!(cap.vault_id == object::id(vault), ENotOwner);
    assert!(vault.balance.value() >= amount, EInsufficient);
    coin::take(&mut vault.balance, amount, ctx)
}`}
      />

      <h2>7. Events</h2>
      <p>
        Events are emitted with <code>sui::event::emit</code>. They are included in
        <code> TransactionEffects</code> and indexed by full nodes, but they are not a
        Move runtime mechanism for inter-module communication. Use them only for off-chain
        observation.
      </p>

      <CodeBlock
        lang="move"
        code={`public struct CupSmashed has copy, drop {
    owner: address,
    volume_ml: u64,
}

public fun smash<T>(cup: Cup<T>, ctx: &TxContext) {
    let Cup { id, volume_ml } = cup;
    sui::event::emit(CupSmashed { owner: ctx.sender(), volume_ml });
    object::delete(id);
}`}
      />

      <h2>8. Testing</h2>
      <p>
        Move has a built-in unit test framework. Tests live next to the sources, are
        written in Move, and run against a simulated runtime that mints test addresses and
        fakes the <code>TxContext</code>.
      </p>

      <CodeBlock
        lang="move"
        filename="tests/cup_tests.move"
        code={`#[test_only]
module my_package::cup_tests {
    use sui::test_scenario;
    use my_package::cup;

    #[test]
    fun can_pour_and_smash() {
        let mut scenario = test_scenario::begin(@0xa11ce);
        let ctx = scenario.ctx();

        let mut c = cup::new<my_package::cup::Coffee>(250, ctx);
        cup::pour(&mut c, 100);
        assert!(cup::volume_ml(&c) == 150, 0);
        cup::smash(c);

        scenario.end();
    }
}`}
      />

      <Callout variant="good" locale="en" title="Recap">
        Modules own types. Abilities decide what you can do with a value: <code>key</code>,
        <code> store</code>, <code>copy</code>, <code>drop</code>. There is no dynamic
        dispatch, no implicit drop, no overflow silently allowed. Everything is checked
        statically. Anything that was not intended does not compile.
      </Callout>
    </PageShell>
  );
}

function Ability({ name, desc }: { name: string; desc: string }) {
  return (
    <div className="rounded-lg border border-line bg-surface-soft p-4">
      <Chip tone="accent">has {name}</Chip>
      <p className="text-sm text-muted leading-relaxed mt-2">{desc}</p>
    </div>
  );
}
