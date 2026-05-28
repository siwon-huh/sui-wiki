import { PageShell } from "@/components/page-shell";
import { CodeBlock } from "@/components/code-block";
import { Callout } from "@/components/callout";
import { Chip } from "@/components/chip";
import { BcsDecoder } from "@/components/diagram/bcs-decoder";
import type { Locale } from "@/i18n/locale";

const slug = "/bcs";

export function BcsArticle({ locale }: { locale: Locale }) {
  if (locale === "ko") {
    return (
      <PageShell
        locale="ko"
        slug={slug}
        kicker="프로토콜 깊이 보기"
        title="BCS, Sui의 직렬화 언어"
        reading="15분"
        intro={
          <>
            Sui의 모든 트랜잭션, 모든 객체, 모든 인증서가 BCS(Binary Canonical
            Serialization)로 직렬화됩니다. 이 챕터는 BCS의 바이트 레이아웃을 풀어 보고,
            실제 트랜잭션의 16진수를 손으로 디코딩해 봅니다. BCS를 알면 Sui RPC를 더
            깊이 다루고, BCS 버그가 보안 이슈가 되는 이유도 보입니다.
          </>
        }
      >
        <BcsDecoder locale="ko" />

        <h2>1. 왜 새 직렬화 포맷인가</h2>
        <p>
          블록체인의 직렬화는 한 가지 까다로운 요구를 가집니다. 같은 데이터는 어디서
          누가 직렬화해도 똑같은 바이트 시퀀스여야 합니다. 직렬화 결과가 검증자 간에
          한 비트라도 다르면 서명이 안 맞고 합의가 깨집니다. JSON은 키 순서, 공백, 숫자
          표현 등에서 모호함이 있어 부적합. Protobuf는 ‘canonical’ 모드가 있지만
          구현이 무겁고 자유도가 큽니다. BCS는 ‘canonical’만 남기고 깎아낸 포맷입니다.
        </p>

        <h2>2. 기본 원칙</h2>
        <ul>
          <li><strong>리틀엔디안.</strong> 모든 정수는 little-endian.</li>
          <li><strong>고정 크기 정수.</strong> u8, u16, u32, u64, u128, u256은 각각 1·2·4·8·16·32바이트.</li>
          <li><strong>가변 길이는 ULEB128.</strong> vector/Map/길이 prefix는 모두 ULEB128.</li>
          <li><strong>구조체는 필드 순서대로.</strong> 별도 태그 없이 선언 순서로 직접 직렬화.</li>
          <li><strong>enum/Option은 1바이트 tag + payload.</strong> tag는 ULEB128 u8.</li>
          <li><strong>맵은 key 오름차순.</strong> 사전식 정렬로 결정론을 강제.</li>
          <li><strong>참조 없음.</strong> 모든 데이터는 인라인 임베드.</li>
        </ul>

        <h2>3. 프리미티브의 바이트</h2>

        <CodeBlock
          lang="rust"
          filename="primitives.bcs"
          code={`u8(0x42)              -> 42
u16(0x1234)           -> 34 12        // little-endian
u32(1_000)            -> e8 03 00 00
u64(1_000_000)        -> 40 42 0f 00 00 00 00 00
bool(true)            -> 01
bool(false)           -> 00
address(0x9c…f3a2)    -> 9c 7d … f3 a2   // fixed 32 bytes
ObjectID = address    -> same 32 bytes`}
        />

        <p>
          주의할 점. <code>bool</code>은 엄격합니다. <code>0x00</code>과{" "}
          <code>0x01</code> 외의 값은 디코딩 오류. 이 엄격성이 canonical입니다.
        </p>

        <h2>4. ULEB128, 가변 길이 정수</h2>
        <p>
          ULEB128은 각 바이트의 상위 1비트가 ‘다음 바이트가 더 있다’는 표시, 하위 7비트가
          값입니다. 작은 숫자는 짧게, 큰 숫자는 길게.
        </p>

        <CodeBlock
          lang="text"
          filename="uleb128.txt"
          code={`0       -> 00
127     -> 7f
128     -> 80 01       // 1000_0000 | 0000_0001  =  (1<<7) + 0
624485  -> e5 8e 26
                       // 빈도가 높은 작은 수에 유리`}
        />

        <p>
          BCS는 <em>vector의 길이</em>, <em>enum의 variant 인덱스</em>, <em>map의 길이</em>를
          모두 ULEB128로 표현합니다.
        </p>

        <h2>5. 복합 타입</h2>

        <CodeBlock
          lang="rust"
          filename="composites.bcs"
          code={`// vector<u8> = [0x42, 0x52, 0x45, 0x57]
04                     // length = 4 (ULEB128)
42 52 45 57            // bytes

// Option<address>::Some(0x9c…)
01                     // tag = 1 (Some)
9c 7d … f3 a2          // payload

// Option<u64>::None
00                     // tag = 0

// (u8, u32) tuple
2a                     // u8 = 42
e8 03 00 00            // u32 = 1000

// struct Coin<T> { id: UID, balance: Balance<T> }
9c 7d … f3 a2          // id = UID (32B)
40 42 0f 00 00 00 00 00 // balance = 1_000_000`}
        />

        <h2>6. enum과 variant index</h2>
        <p>
          Move의 enum과 Rust의 enum은 같은 BCS 표현을 씁니다. variant index를 ULEB128로
          쓰고, 그 뒤에 payload가 옵니다. variant가 256개 이하라면 사실상 1바이트.
        </p>

        <CodeBlock
          lang="rust"
          filename="ptb-input-enum.bcs"
          code={`enum CallArg {
    Pure(vector<u8>),
    Object(ObjectArg),
}

// Pure([0x68, 0x69]) → "hi"
00                     // variant 0 = Pure
02                     // inner vector length = 2
68 69                  // bytes

// Object(ImmOrOwnedObject((id, version, digest)))
01                     // variant 1 = Object
00                     // ObjectArg::ImmOrOwnedObject
… 32B id … 8B version … 32B digest …`}
        />

        <h2>7. 실제 트랜잭션 한 건의 BCS</h2>
        <p>
          Sui 트랜잭션의 상위 구조 (간략화).
        </p>

        <CodeBlock
          lang="rust"
          filename="transaction-data.bcs"
          code={`enum TransactionData {
    V1(TransactionDataV1),
}

struct TransactionDataV1 {
    kind: TransactionKind,            // enum
    sender: address,                  // 32B
    gas_data: GasData {
        payment: vector<ObjectRef>,   // ULEB128 len + items
        owner: address,
        price: u64,
        budget: u64,
    },
    expiration: Expiration,           // enum
}

enum TransactionKind {
    ProgrammableTransaction(PTB),
    ChangeEpoch(...),
    Genesis(...),
    ConsensusCommitPrologue(...),
    AuthenticatorStateUpdate(...),
    RandomnessStateUpdate(...),
}`}
        />

        <p>
          이 구조가 통째로 한 시퀀스의 바이트로 직렬화됩니다. sender의 32바이트, gas
          coin 참조 vector의 ULEB128 길이, 그리고 각 코인 참조의 (id, version, digest)가
          순서대로 박힙니다. ‘트랜잭션 다이제스트’는 이 바이트 시퀀스의 BLAKE2b 해시
          입니다.
        </p>

        <Callout variant="key" locale="ko">
          서명 도메인 분리(intent prefix)가 BCS 앞에 붙습니다. Sui는{" "}
          <Chip mono tone="accent">intent(scope=0, version=0, app_id=0)</Chip> 같은 3바이트를
          BCS 직렬화의 맨 앞에 prepend 한 뒤 그 결과를 BLAKE2b 해시한 값을 서명합니다.
          이게 있어서 같은 페이로드가 다른 도메인(예: PersonalMessage)에서 재사용되지
          않습니다.
        </Callout>

        <h2>8. 직접 디코딩해 보기</h2>
        <p>
          상단의 디코더에서 ‘Coin&lt;SUI&gt;’ 프리셋을 보면 32바이트 UID 뒤에 8바이트
          little-endian u64가 그대로 박혀 있습니다. <code>40 42 0f 00 00 00 00 00</code>은{" "}
          <code>0x0f4240</code> = 1,000,000 MIST = 0.001 SUI. ‘PTB Input::Pure’ 프리셋은
          1바이트 enum tag <code>00</code>, ULEB128 길이 <code>02</code>, 그리고 ASCII{" "}
          <code>68 69</code> = "hi".
        </p>

        <h2>9. BCS 버그가 보안 이슈가 되는 이유</h2>
        <ul>
          <li>
            <strong>Canonical 위반.</strong> 같은 값에 두 가지 직렬화가 가능하면, 한 쪽은
            서명을 검증하고 다른 쪽은 다른 효과를 실행할 수 있습니다.
          </li>
          <li>
            <strong>길이/오버플로.</strong> ULEB128 길이를 충분히 검사하지 않으면 메모리
            과할당 또는 정수 overflow가 가능합니다.
          </li>
          <li>
            <strong>variant 인덱스 범위 검사 누락.</strong> 알 수 없는 variant tag를 받아도
            거절하지 않으면 ‘서명이 검증된 알 수 없는 트랜잭션’이라는 위험한 상태가 됩니다.
          </li>
        </ul>

        <p>
          Sui의 BCS 구현(<code>bcs</code> Rust 크레이트, JS SDK의 <code>@mysten/bcs</code>)은
          이 모든 케이스를 엄격하게 거절합니다. 자체 BCS 구현을 쓰는 경우 이 부분이 감사
          타깃입니다.
        </p>

        <Callout variant="good" locale="ko" title="요약">
          BCS는 ‘하나의 데이터 = 하나의 바이트 시퀀스’를 강제하는 결정론적 직렬화입니다.
          ULEB128로 가변 길이를 표현하고, enum은 variant 인덱스 + payload, 구조체는 필드
          순서 그대로, 맵은 키 정렬. Sui 트랜잭션 다이제스트는 이 바이트 위에 intent
          prefix를 붙여 BLAKE2b 해시한 값입니다.
        </Callout>
      </PageShell>
    );
  }

  return (
    <PageShell
      locale="en"
      slug={slug}
      kicker="Protocol deep dive"
      title="BCS, Sui's wire format"
      reading="15 min"
      intro={
        <>
          Every Sui transaction, every object, every certificate is serialized with
          BCS (Binary Canonical Serialization). This chapter walks BCS's byte layout
          and decodes a real transaction by hand. Knowing BCS makes Sui RPC less
          opaque and explains why a BCS bug is a safety bug.
        </>
      }
    >
      <BcsDecoder locale="en" />

      <h2>1. Why a new serialization format</h2>
      <p>
        Blockchain serialization has one tricky requirement. The same value must
        produce the same bytes everywhere. One bit of variation between validators
        breaks signatures. JSON is ambiguous on key order, whitespace, and number
        formatting. Protobuf has a "canonical" mode but it is fiddly. BCS removes
        every degree of freedom and keeps only canonical encodings.
      </p>

      <h2>2. Core rules</h2>
      <ul>
        <li><strong>Little-endian</strong> for every integer.</li>
        <li><strong>Fixed-width integers</strong>: u8, u16, u32, u64, u128, u256.</li>
        <li><strong>Variable lengths use ULEB128</strong>: vector lengths, map sizes, enum tags.</li>
        <li><strong>Structs are inlined</strong>, fields in declaration order with no separator.</li>
        <li><strong>Enums and Option</strong>: ULEB128 variant index, then payload.</li>
        <li><strong>Maps are sorted by key</strong> in lexicographic order.</li>
        <li><strong>No references</strong>, every value is embedded inline.</li>
      </ul>

      <h2>3. Primitives</h2>

      <CodeBlock
        lang="rust"
        filename="primitives.bcs"
        code={`u8(0x42)              -> 42
u16(0x1234)           -> 34 12        // little-endian
u32(1_000)            -> e8 03 00 00
u64(1_000_000)        -> 40 42 0f 00 00 00 00 00
bool(true)            -> 01
bool(false)           -> 00
address(0x9c…f3a2)    -> 9c 7d … f3 a2   // fixed 32 bytes
ObjectID = address    -> same 32 bytes`}
      />

      <p>
        <code>bool</code> is strict. Any byte other than <code>0x00</code> or
        <code> 0x01</code> is a decode error. That strictness is what makes the
        encoding canonical.
      </p>

      <h2>4. ULEB128, variable-width integers</h2>
      <p>
        Each byte's top bit is "more bytes follow", the low 7 bits carry the value.
        Small numbers stay short, large ones grow.
      </p>

      <CodeBlock
        lang="text"
        filename="uleb128.txt"
        code={`0       -> 00
127     -> 7f
128     -> 80 01       // (1<<7) + 0
624485  -> e5 8e 26
// optimized for the small-numbers-are-common case`}
      />

      <p>
        BCS uses ULEB128 for vector lengths, enum variant indices, and map sizes.
      </p>

      <h2>5. Composites</h2>

      <CodeBlock
        lang="rust"
        filename="composites.bcs"
        code={`// vector<u8> = [0x42, 0x52, 0x45, 0x57]
04                     // length = 4 (ULEB128)
42 52 45 57            // bytes

// Option<address>::Some(0x9c…)
01                     // tag = 1 (Some)
9c 7d … f3 a2          // payload

// Option<u64>::None
00                     // tag = 0

// (u8, u32) tuple
2a                     // u8 = 42
e8 03 00 00            // u32 = 1000

// struct Coin<T> { id: UID, balance: Balance<T> }
9c 7d … f3 a2          // id = UID (32B)
40 42 0f 00 00 00 00 00 // balance = 1_000_000`}
      />

      <h2>6. Enums and variant indices</h2>
      <p>
        Move enums and Rust enums share the BCS encoding. ULEB128 variant index,
        then the payload. With fewer than 256 variants, that index is effectively
        one byte.
      </p>

      <CodeBlock
        lang="rust"
        filename="ptb-input-enum.bcs"
        code={`enum CallArg {
    Pure(vector<u8>),
    Object(ObjectArg),
}

// Pure([0x68, 0x69]) → "hi"
00                     // variant 0 = Pure
02                     // inner vector length = 2
68 69                  // bytes

// Object(ImmOrOwnedObject((id, version, digest)))
01                     // variant 1 = Object
00                     // ObjectArg::ImmOrOwnedObject
… 32B id … 8B version … 32B digest …`}
      />

      <h2>7. The full transaction shape</h2>
      <p>The top of a Sui transaction (simplified).</p>

      <CodeBlock
        lang="rust"
        filename="transaction-data.bcs"
        code={`enum TransactionData {
    V1(TransactionDataV1),
}

struct TransactionDataV1 {
    kind: TransactionKind,            // enum
    sender: address,                  // 32B
    gas_data: GasData {
        payment: vector<ObjectRef>,   // ULEB128 len + items
        owner: address,
        price: u64,
        budget: u64,
    },
    expiration: Expiration,           // enum
}

enum TransactionKind {
    ProgrammableTransaction(PTB),
    ChangeEpoch(...),
    Genesis(...),
    ConsensusCommitPrologue(...),
    AuthenticatorStateUpdate(...),
    RandomnessStateUpdate(...),
}`}
      />

      <p>
        The whole thing serializes to a single byte sequence: sender's 32 bytes,
        the gas payment vector's ULEB128 length, then each (id, version, digest)
        triple. The transaction digest is the BLAKE2b hash of that sequence.
      </p>

      <Callout variant="key" locale="en">
        A signing-domain prefix (intent prefix) sits in front of the BCS bytes.
        Sui prepends <Chip mono tone="accent">intent(scope=0, version=0, app_id=0)</Chip>,
        three bytes, before hashing with BLAKE2b. That separator stops the same
        payload from being replayed under a different domain (say,
        PersonalMessage).
      </Callout>

      <h2>8. Decode one by hand</h2>
      <p>
        Take the "Coin&lt;SUI&gt;" preset in the decoder above. The 32-byte UID is
        followed by an 8-byte little-endian u64. The bytes
        <code> 40 42 0f 00 00 00 00 00</code> are <code>0x0f4240</code> = 1,000,000
        MIST = 0.001 SUI. The "PTB Input::Pure" preset is one enum tag byte
        <code> 00</code>, a ULEB128 length <code>02</code>, then ASCII
        <code> 68 69</code> for "hi".
      </p>

      <h2>9. Why a BCS bug is a security bug</h2>
      <ul>
        <li>
          <strong>Canonical violation.</strong> Two encodings of the same value let
          an attacker get a signature on one and execute the other.
        </li>
        <li>
          <strong>Length or overflow checks missed.</strong> An unchecked ULEB128
          length can blow up memory or wrap around.
        </li>
        <li>
          <strong>Unknown variant accepted.</strong> Failing to reject an unknown
          enum tag leaves you with a "signed but unknown" transaction.
        </li>
      </ul>

      <p>
        Sui's BCS implementation (the <code>bcs</code> Rust crate and
        <code> @mysten/bcs</code> on the JS side) rejects all of these. Anyone
        rolling their own BCS implementation should audit these specifically.
      </p>

      <Callout variant="good" locale="en" title="Recap">
        BCS enforces one byte sequence per value. ULEB128 carries variable
        lengths, enums use a variant index plus payload, structs are fields in
        order, maps are key-sorted. Sui's transaction digest is BLAKE2b over the
        BCS bytes prefixed with the intent triple.
      </Callout>
    </PageShell>
  );
}
