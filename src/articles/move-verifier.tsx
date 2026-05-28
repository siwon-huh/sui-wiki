import { PageShell } from "@/components/page-shell";
import { CodeBlock } from "@/components/code-block";
import { Callout } from "@/components/callout";
import { Chip } from "@/components/chip";
import { VerifierRules } from "@/components/diagram/verifier-rules";
import type { Locale } from "@/i18n/locale";

const slug = "/move-verifier";

export function MoveVerifierArticle({ locale }: { locale: Locale }) {
  if (locale === "ko") {
    return (
      <PageShell
        locale="ko"
        slug={slug}
        kicker="Move 심화"
        title="Move 바이트코드 검증기"
        reading="13분"
        intro={
          <>
            Move의 안전성은 컴파일러뿐 아니라 <strong>바이트코드 검증기</strong>에서 옵니다.
            패키지가 체인에 올라가기 직전, Sui의 검증기는 바이트코드를 다시 한 번
            스캐닝해서 ‘이 모듈이 Move의 모든 불변식을 지키는가’를 확인합니다. 통과하지
            못하면 publish 자체가 거절됩니다. 이 챕터는 그 검사들이 무엇이고 어떤 패턴을
            거절하는지 봅니다.
          </>
        }
      >
        <VerifierRules locale="ko" />

        <h2>1. 컴파일러는 왜 충분하지 않은가</h2>
        <p>
          컴파일러는 우리가 짠 소스 위에서 검사합니다. 하지만 체인은 <em>바이트코드</em>를
          실행합니다. 누군가 손으로 만든 악의적인 바이트코드를 올린다면? 컴파일러를
          우회한 셈입니다. 그래서 Sui는 publish 트랜잭션이 들어오면 컴파일러가 만든
          바이트코드를 ‘신뢰하지 않고’ 다시 검증합니다. 이게 검증기의 존재 이유입니다.
        </p>

        <h2>2. 검증기가 보는 8개 차원</h2>
        <ol>
          <li>
            <strong>Reference safety.</strong> 차용 검사기. 가변/불변 참조 충돌, dangling
            reference, 같은 슬롯의 동시 mut 차용 등을 거절.
          </li>
          <li>
            <strong>Abilities.</strong> 모든 명령(<code>MoveLoc</code>, <code>CopyLoc</code>,
            <code>StLoc</code>, <code>Pop</code> 등)이 해당 타입의 능력에 맞는지 확인.
            copy가 없으면 CopyLoc 거절, drop이 없으면 Pop 거절.
          </li>
          <li>
            <strong>Type checking.</strong> 함수 호출의 인수 타입, 반환 타입, 제네릭
            substitution.
          </li>
          <li>
            <strong>Stack height.</strong> 모든 명령 후 스택 크기가 결정론적이어야 함.
            루프와 분기에서도.
          </li>
          <li>
            <strong>Bounds.</strong> 함수 인덱스, 모듈 인덱스, 상수 인덱스가 테이블 안에
            있어야.
          </li>
          <li>
            <strong>Code structure.</strong> 함수 경계, control flow graph가 wellformed.
            모든 경로가 return 또는 abort로 끝나야.
          </li>
          <li>
            <strong>Acquires.</strong> (Move 1.x 잔재) 어떤 글로벌 리소스를 락 잡는지가
            선언과 일치해야. Sui Move에서는 거의 안 쓰이지만 여전히 검사.
          </li>
          <li>
            <strong>Friend visibility.</strong> <Chip mono>public(friend)</Chip> 호출이
            friend 선언이 있는 곳에서만 일어나는지.
          </li>
        </ol>

        <h2>3. 차용 검사기, 핵심 알고리즘</h2>
        <p>
          가장 까다로운 부분. Move의 borrow checker는 추상 상태에서 동작합니다. 각
          참조가 ‘어느 슬롯을 가리키는가’를 ‘borrow graph’로 추적하고, 다음 규칙을
          강제합니다.
        </p>

        <ul>
          <li>같은 위치에 대해 가변 차용은 한 번에 하나.</li>
          <li>가변 차용이 살아 있는 동안 불변 차용 금지(역도 마찬가지).</li>
          <li>함수가 반환되기 전에 그 함수에서 만들어진 모든 가변 차용이 종료.</li>
        </ul>

        <CodeBlock
          lang="move"
          code={`public fun reject(v: &mut vector<u64>): u64 {
    let a = &v[0];          // immutable borrow of v
    v.push_back(1);          // wants &mut v ← conflict
    *a
}`}
        />

        <p>
          위 함수는 컴파일도 거절되고, 만약 어떻게든 바이트코드로 들어와도 검증기가
          잡습니다.
        </p>

        <h2>4. 능력 검사의 실제 명령 단위 동작</h2>
        <p>
          Move 바이트코드의 모든 push/pop 명령은 능력 비트에 묶여 있습니다.
        </p>

        <CodeBlock
          lang="text"
          filename="bytecode-snippets.txt"
          code={`CopyLoc(x)   // x의 타입에 copy가 있어야 한다
MoveLoc(x)   // 일반적인 이동. 능력 무관.
StLoc(x)     // x를 채울 때 옛 값이 있으면 drop 가능해야 한다
Pop          // 스택 상단 값을 버린다 → 그 타입에 drop이 있어야 한다
Branch L     // 분기 양쪽 스택이 동등한 ability set이어야 한다`}
        />

        <p>
          ‘<code>Pop</code> 직전 스택 상단이 drop이 없는 타입이면 거절’이 가장 자주
          마주치는 케이스입니다. 컴파일러는 이걸 미리 잡지만, 외부에서 들어온 바이트코드
          에서는 검증기가 마지막 방어선.
        </p>

        <h2>5. 스택 높이 일관성</h2>
        <p>
          Move VM은 함수 시작 시 스택 높이를 0으로 가정하지 않습니다. 함수 인수만큼
          준비된 상태에서 시작하고, 분기와 루프를 거치면서도 모든 join 지점에서 스택
          높이가 결정론적이어야 합니다.
        </p>

        <CodeBlock
          lang="move"
          code={`public fun reject_unbalanced(x: bool): u64 {
    if (x) {
        let a = 1; a
    } else {
        // 빈 분기. join 시점에 스택 높이가 다름 → 검증기 거절
    }
}`}
        />

        <p>
          위는 컴파일러 단계에서 거절. 하지만 손으로 만든 악성 바이트코드라면 검증기가
          control flow graph를 traverse 하면서 잡습니다. 이 검사는 ‘모든 명령 후 스택
          상태를 알 수 있다’는 결정론을 보장합니다.
        </p>

        <h2>6. 객체 안전성 (Sui 고유 확장)</h2>
        <p>
          위 7개는 Move Core의 일반 검사. Sui는 객체 모델을 위해 추가 검사를 얹습니다.
        </p>

        <ul>
          <li>
            <strong>UID 생성.</strong> <code>object::new(ctx)</code>를 통해서만 UID가
            만들어져야 합니다. 검증기는 UID의 외부 construction을 거절합니다.
          </li>
          <li>
            <strong>UID 삭제.</strong> 객체가 분해될 때 UID는 반드시 <code>object::delete</code>
            로 처리되어야 합니다.
          </li>
          <li>
            <strong>Init 함수 시그니처.</strong> <code>init</code>은 정확히 한 번 호출,
            인수는 (one-time-witness, &mut TxContext) 또는 (&mut TxContext)만. 다른
            시그니처는 거절.
          </li>
          <li>
            <strong>Entry 함수 시그니처.</strong> entry 함수는 객체 타입을 직접 반환할
            수 없습니다. PTB 결과로 흘릴 수 없는 값이 만들어지는 걸 막습니다.
          </li>
          <li>
            <strong>Transfer 가시성.</strong> <code>transfer::transfer/share/freeze</code>의
            non-public 변종은 정의 모듈 외에서 호출 시 거절.
          </li>
        </ul>

        <Callout variant="key" locale="ko">
          Sui 객체 안전성 규칙은 ‘Move 코어에서는 합법인 것을 Sui에서는 추가로 막는’
          오버레이입니다. 그래서 Sui Move 바이트코드는 Aptos Move 바이트코드와 100%
          호환되지 않습니다. 같은 컴파일러, 다른 검증기.
        </Callout>

        <h2>7. 업그레이드 호환성 검사</h2>
        <p>
          publish가 아닌 <strong>upgrade</strong> 트랜잭션이면 검증기가 한 단계 더 합니다.
          기존 패키지와 새 패키지를 비교해 ‘UpgradeCap의 policy가 허용하는 범위’인지
          확인합니다.
        </p>

        <ul>
          <li>
            <strong>COMPATIBLE.</strong> 기존 public 함수 시그니처 유지, struct 레이아웃
            하위 호환. 새 함수와 모듈은 추가 가능.
          </li>
          <li>
            <strong>ADDITIVE.</strong> 새 모듈/entry만 추가 허용. 기존 코드는 byte-identical.
          </li>
          <li>
            <strong>DEP_ONLY.</strong> 의존성 변경만 허용.
          </li>
        </ul>

        <p>
          업그레이드가 거절되는 가장 흔한 원인은 ‘public 함수의 시그니처를 살짝 바꿈’
          입니다. 인수 타입 하나만 바뀌어도 호환성 위반.
        </p>

        <h2>8. 검증기 통과 ≠ 안전</h2>
        <p>
          검증기는 ‘Move 언어의 불변식’을 강제합니다. 비즈니스 로직의 버그는 막지
          못합니다. 100% 검증기 통과한 코드가 잘못된 산술, 인증 누락, 오라클 검증 실패
          등으로 자산을 날리는 케이스는 충분히 가능합니다.
        </p>

        <p>
          그래서 Move 진영은 <strong>Move Prover</strong>라는 별도 도구를 운영합니다.
          spec 언어로 ‘이 함수가 끝났을 때 잔고 합이 보존된다’ 같은 사후 조건을 적으면,
          SMT 솔버가 모든 입력에 대해 그 조건이 성립하는지 증명을 시도합니다. Sui
          DeFi 핵심 모듈들은 이 prover spec을 함께 운영합니다.
        </p>

        <Callout variant="good" locale="ko" title="요약">
          Move 바이트코드 검증기는 publish 시점에 바이트코드를 다시 한 번 검사해서
          능력·차용·스택·타입·구조 8개 차원을 확인합니다. Sui는 그 위에 객체 모델
          전용 규칙(UID 생성/삭제, init 시그니처, transfer 가시성, 업그레이드
          호환성)을 얹어, 컴파일러를 우회한 악성 바이트코드도 체인에 들어오지 못하게
          막습니다.
        </Callout>
      </PageShell>
    );
  }

  return (
    <PageShell
      locale="en"
      slug={slug}
      kicker="Move deep dive"
      title="The Move bytecode verifier"
      reading="13 min"
      intro={
        <>
          Move's safety lives in the compiler <em>and</em> in the
          <strong> bytecode verifier</strong>. Before a package lands on chain, Sui
          re-scans the bytecode to confirm Move's invariants hold. If it does not,
          publish is rejected. This chapter walks through the checks the verifier
          runs and the patterns it refuses.
        </>
      }
    >
      <VerifierRules locale="en" />

      <h2>1. Why the compiler is not enough</h2>
      <p>
        The compiler runs on source. The chain runs <em>bytecode</em>. If someone
        hand-crafts malicious bytecode and ships it, the compiler is bypassed. So
        Sui treats every publish transaction's bytecode as untrusted and verifies
        it again. That is the verifier's reason to exist.
      </p>

      <h2>2. The eight dimensions the verifier checks</h2>
      <ol>
        <li>
          <strong>Reference safety.</strong> The borrow checker, applied to
          bytecode. No conflicting mutable borrows, no dangling references.
        </li>
        <li>
          <strong>Abilities.</strong> Every instruction (<code>CopyLoc</code>,
          <code>MoveLoc</code>, <code>StLoc</code>, <code>Pop</code>) matches its
          operand type's abilities. No <code>CopyLoc</code> on non-copy types, no
          <code>Pop</code> on non-drop types.
        </li>
        <li>
          <strong>Type checking.</strong> Argument types, return types, generic
          substitutions all check out.
        </li>
        <li>
          <strong>Stack height.</strong> Stack size is deterministic after every
          instruction, even across branches and loops.
        </li>
        <li>
          <strong>Bounds.</strong> Function, module, constant indices live within
          their tables.
        </li>
        <li>
          <strong>Code structure.</strong> Function boundaries, control-flow graph
          is well-formed, every path ends in return or abort.
        </li>
        <li>
          <strong>Acquires.</strong> Legacy from Move 1.x. Rarely used on Sui Move
          but still checked.
        </li>
        <li>
          <strong>Friend visibility.</strong> <Chip mono>public(friend)</Chip> calls
          only happen where the friend relationship is declared.
        </li>
      </ol>

      <h2>3. The borrow checker, core algorithm</h2>
      <p>
        Trickiest piece. Move's borrow checker works on abstract state. Each
        reference is tracked against the slot it points to in a borrow graph,
        with these rules.
      </p>

      <ul>
        <li>Only one mutable borrow against the same location at a time.</li>
        <li>No immutable borrows while a mutable borrow is live (and vice versa).</li>
        <li>Every mutable borrow inside a function must end before return.</li>
      </ul>

      <CodeBlock
        lang="move"
        code={`public fun reject(v: &mut vector<u64>): u64 {
    let a = &v[0];          // immutable borrow of v
    v.push_back(1);          // wants &mut v ← conflict
    *a
}`}
      />

      <p>
        The compiler rejects this. If the bytecode were forged to skip the
        compiler, the verifier catches it.
      </p>

      <h2>4. Ability checks at the instruction level</h2>
      <p>Every push/pop in Move bytecode is tied to an ability bit.</p>

      <CodeBlock
        lang="text"
        filename="bytecode-snippets.txt"
        code={`CopyLoc(x)   // x's type must have copy
MoveLoc(x)   // ordinary move, no ability needed
StLoc(x)     // overwriting must drop the prior value
Pop          // popping a value requires drop
Branch L     // both arms must converge with the same ability set`}
      />

      <p>
        "<code>Pop</code> on a non-drop type" is the most common rejection. The
        compiler catches it early, but the verifier is the last line of defense
        against external bytecode.
      </p>

      <h2>5. Stack-height consistency</h2>
      <p>
        The Move VM doesn't assume an empty stack at function entry. It starts
        with the function's argument frame, and through branches and loops, every
        join point must agree on stack height.
      </p>

      <CodeBlock
        lang="move"
        code={`public fun reject_unbalanced(x: bool): u64 {
    if (x) {
        let a = 1; a
    } else {
        // empty branch. stacks disagree at join ← rejected
    }
}`}
      />

      <p>
        This is caught by the compiler. For hand-rolled malicious bytecode, the
        verifier walks the control-flow graph. The check guarantees "we can know
        the stack state after every instruction" — a determinism precondition.
      </p>

      <h2>6. Object safety, Sui's extra layer</h2>
      <p>
        The first eight checks come from Move Core. Sui adds its own checks for
        the object model.
      </p>

      <ul>
        <li>
          <strong>UID creation.</strong> UIDs must come from
          <code> object::new(ctx)</code>. External constructions are rejected.
        </li>
        <li>
          <strong>UID destruction.</strong> When an object is destructured, the UID
          must be passed to <code>object::delete</code>.
        </li>
        <li>
          <strong>Init signature.</strong> <code>init</code> runs exactly once at
          publish. Arguments must be (one-time-witness, &mut TxContext) or
          (&mut TxContext). Other signatures are rejected.
        </li>
        <li>
          <strong>Entry function signature.</strong> Entry functions cannot return
          object types directly. That prevents producing values the PTB pipeline
          cannot consume.
        </li>
        <li>
          <strong>Transfer visibility.</strong> Non-public variants of
          <code> transfer::transfer/share/freeze</code> can only be called from
          the defining module.
        </li>
      </ul>

      <Callout variant="key" locale="en">
        Sui's object-safety rules are an overlay that further restricts what Move
        Core would accept. As a consequence, Sui Move bytecode is not
        byte-compatible with Aptos Move bytecode. Same compiler, different
        verifier.
      </Callout>

      <h2>7. Upgrade compatibility checks</h2>
      <p>
        For <strong>upgrade</strong> transactions, the verifier compares the old
        and new packages against the UpgradeCap's policy.
      </p>

      <ul>
        <li>
          <strong>COMPATIBLE.</strong> Existing public function signatures stay,
          struct layouts stay backward-compatible. New modules and functions are
          fine.
        </li>
        <li>
          <strong>ADDITIVE.</strong> Only new modules or entry functions. Existing
          code must be byte-identical.
        </li>
        <li>
          <strong>DEP_ONLY.</strong> Only dependency list may change.
        </li>
      </ul>

      <p>
        The most common upgrade rejection: changing a public function signature
        by one argument. Any change at all in a public-function ABI fails
        compatibility.
      </p>

      <h2>8. Verifier-clean does not mean safe</h2>
      <p>
        The verifier enforces Move's language invariants. Business-logic bugs
        slip through. Code can pass every verifier check and still drain funds
        with bad arithmetic, missing auth, broken oracle handling.
      </p>

      <p>
        That is why Move ships <strong>Move Prover</strong>. You write
        post-conditions in a spec language ("balance sum is preserved by this
        function"), and an SMT solver attempts a proof across all inputs. Sui's
        core DeFi modules ship prover specs alongside the code.
      </p>

      <Callout variant="good" locale="en" title="Recap">
        The Move bytecode verifier rechecks every publish against ability,
        borrow, stack, type, and structural rules — eight dimensions in Move
        Core. Sui layers object-model rules on top (UID lifecycle, init
        signature, transfer visibility, upgrade compatibility). Together they
        block malicious bytecode from reaching chain even if the compiler is
        bypassed.
      </Callout>
    </PageShell>
  );
}
