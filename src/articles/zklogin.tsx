import { PageShell } from "@/components/page-shell";
import { CodeBlock } from "@/components/code-block";
import { Callout } from "@/components/callout";
import { Chip } from "@/components/chip";
import { ZkLoginFlow } from "@/components/diagram/zklogin-flow";
import type { Locale } from "@/i18n/locale";

const slug = "/zklogin";

export function ZkLoginArticle({ locale }: { locale: Locale }) {
  if (locale === "ko") {
    return (
      <PageShell
        locale="ko"
        slug={slug}
        kicker="10화, 프로토콜"
        title="zkLogin, OAuth로 Sui 트랜잭션에 서명하기"
        reading="13분"
        intro={
          <>
            zkLogin은 ‘왜 사용자가 트랜잭션 하나 보내려고 시드 문구가 필요한가’라는 질문에
            대한 Sui의 대답입니다. Groth16 zk-SNARK 덕분에 사용자가 Google(또는 호환되는
            아무 OpenID Provider)에 로그인하면, 그 결과로 얻은 JWT가 검증자가 받아들이는
            Sui 서명으로 바뀝니다. 그 와중에 사용자의 OAuth 신원은 체인에 새지 않습니다.
            이 챕터는 그 회로와, 그것을 감싸고 있는 프로토콜을 풀어 봅니다.
          </>
        }
      >
        <ZkLoginFlow locale="ko" />

        <h2>1. zkLogin은 어떤 문제를 푸나</h2>
        <p>
          어느 체인의 어느 지갑이든, 사용자가 개인키를 들고 있다고 가정합니다. 온보딩 비용은
          시드 문구가 좌우하죠. 받아 적고, 안전하게 보관하고, 잃어버리면 복구하고. Web2
          사용자를 그 깔때기에 통과시키는 일이 전환율을 가차 없이 깎습니다.
        </p>

        <p>
          zkLogin은 시드 문구를 ‘OIDC 연합’ 이야기로 바꿉니다. 사용자의 구글 계정이 인증
          요소입니다. Sui 주소는 결정론적으로 유도되고, 서명은 임시 키로 만들어지고,
          사용자는 복구 문구를 영영 안 봅니다.
        </p>

        <Callout variant="key" locale="ko">
          zkLogin은 <strong>자기 보관(self-custodial)</strong>입니다. OpenID Provider는
          사용자 계정을 막을 수는 있지만 자금을 옮길 수는 없습니다. 솔트 서비스는
          사용자를 rate-limit 할 수는 있지만 서명을 할 수는 없습니다. 트랜잭션이 필요로
          하는 유일한 자격은, 사용자가 SNARK를 통해 자기가 가진 임시 키에 대한 통제권을
          증명하는 것입니다.
        </Callout>

        <h2>2. 암호학 재료들</h2>
        <ul>
          <li>
            <strong>OpenID Provider (OP)</strong>: Google, Facebook, Twitch, Apple, Kakao
            등. 서명된 JWT를 발행한다.
          </li>
          <li>
            <strong>임시 Ed25519 키쌍</strong>: 세션용으로 클라이언트가 만들고, 정한{" "}
            <Chip mono>max_epoch</Chip>까지만 유효.
          </li>
          <li>
            <strong>사용자 솔트</strong>: 16바이트 무작위 값. 구글 계정에 더해 사용자가
            통제하는 비밀로 주소를 한정한다.
          </li>
          <li>
            <strong>zkLogin 회로</strong>: BN254 위의 Groth16 SNARK. JWT와 임시 키가 서로
            묶여 있다는 사실을 JWT의 claim을 드러내지 않고 증명한다.
          </li>
          <li>
            <strong>OP의 JWKS</strong>: 검증자가 별도 채널로 가져와 온체인에 캐시하는
            공개키. 회로 안에서 JWT 서명 검증에 쓰인다.
          </li>
        </ul>

        <h2>3. 흐름을 자세히</h2>

        <h3>1단계, 임시 키와 nonce</h3>
        <p>
          지갑이 새 Ed25519 키쌍을 만듭니다. 공개키와 만료 에폭, 그리고 약간의 무작위성을
          묶는 nonce를 계산합니다.
        </p>

        <CodeBlock
          lang="typescript"
          code={`const eph = Ed25519Keypair.generate();
const maxEpoch = currentEpoch + 4;     // 약 4일 유효
const randomness = generateRandomness();   // 16 bytes

const nonce = generateNonce(eph.getPublicKey(), maxEpoch, randomness);
// = base64url( blake2b( ephPk || maxEpoch || randomness ) )`}
        />

        <h3>2단계, OAuth 로그인</h3>
        <p>
          지갑이 nonce를 함께 실어 OP의 authorize 엔드포인트로 리다이렉트합니다. 사용자가
          인증을 마치면 OP가 JWT를 돌려주는데, <Chip mono>nonce</Chip> 필드가 우리가
          계산한 그 값과 일치합니다. 이 단계는 어떤 Web2 로그인에서나 보던 OAuth와
          동일합니다.
        </p>

        <CodeBlock
          lang="json"
          filename="디코딩된 JWT"
          code={`{
  "iss":   "https://accounts.google.com",
  "aud":   "<your-app-client-id>",
  "sub":   "1234567890",        // iss + aud 안에서의 안정적인 user id
  "nonce": "<our-nonce>",
  "iat":   1748460000,
  "exp":   1748463600
}`}
        />

        <h3>3단계, 솔트와 주소 시드</h3>
        <p>
          지갑이 사용자의 16바이트 솔트를 가져옵니다. 솔트 서비스에서, 또는 자기 보관 저장소에서.
          그러고는 이렇게 계산합니다.
        </p>

        <CodeBlock
          lang="typescript"
          code={`const seed = poseidon([sub, iss, aud, salt]) % BN254_FIELD_ORDER;
const address = blake2b(0x05 || iss_bytes_len || iss || seed_bytes);  // 32 bytes`}
        />

        <p>
          같은 구글 계정이라도 솔트가 다르면 다른 Sui 주소가 나옵니다. 솔트는 체인에 절대
          올라가지 않습니다. OAuth 신원을 특정 Sui 신원에 묶어 주는 로컬 비밀입니다.
        </p>

        <Callout variant="warn" locale="ko">
          솔트를 잃어버리면 OAuth 신원만으로는 주소를 다시 유도할 수 없습니다. 사용자를
          위해 보관해 주는 솔트 서비스도 있고(Mysten Labs도 운영합니다), 자기 보관도
          가능합니다. 대부분 프로덕션 dApp은 하나를 골라 일관되게 씁니다. 사용자가 굳이
          알 필요는 없게요.
        </Callout>

        <h3>4단계, SNARK</h3>
        <p>여기가 암호학적으로 무거운 부분입니다. Groth16 회로는</p>

        <ul>
          <li><em>private witness</em>: 전체 JWT, 사용자 솔트, JWT 서명.</li>
          <li>
            <em>public input</em>: iss, aud, 임시 공개키, max_epoch, 주소 시드, JWT 만료,
            그리고 파싱된 claim의 해시.
          </li>
        </ul>

        <p>를 받아 다음을 한꺼번에 증명합니다.</p>

        <ol>
          <li>JWT가 OP의 서명을 받았다. 회로는 JWT의 <Chip mono>kid</Chip>에 해당하는 JWKS 공개키로 검증한다.</li>
          <li>JWT의 <Chip mono>nonce</Chip>가 (eph_pk, max_epoch, randomness)의 blake2b이다.</li>
          <li>주소 시드는 (sub, iss, aud, salt)의 poseidon 해시이다.</li>
          <li>JWT의 만료가 우리가 공개 입력으로 박은 값과 일치한다.</li>
        </ol>

        <p>
          증명 크기는 약 5 kB, 검증자의 CPU에서 검증은 약 3 ms가 걸립니다. 회로는 프로토콜
          차원에서 고정이고, Mysten의 trusted setup 출력만 검증에 쓰입니다.
        </p>

        <h3>5단계, 온체인 서명</h3>
        <p>
          사용자가 임시 키로 트랜잭션의 intent message에 서명합니다. 체인으로 보내지는
          결합 서명 페이로드는 다음과 같습니다.
        </p>

        <CodeBlock
          lang="rust"
          filename="개념도"
          code={`struct ZkLoginSignature {
    flag: 0x05,
    eph_sig: Ed25519Signature,
    eph_pk:  Ed25519PublicKey,
    max_epoch: u64,
    jwt_iss: String,
    iss_pk_id: Bytes,     // JWKS 키의 kid
    address_seed: BN254Scalar,
    proof: Groth16Proof,
    user_signature: UserSignature,
}`}
        />

        <p>
          검증자가 세 가지를 확인합니다. 임시 서명이 intent와 일치하는가, 공개 입력에 대해
          증명이 유효한가, 현재 epoch가 max_epoch보다 작은가. 모두 통과하면, 그 트랜잭션은
          <Chip mono> address = blake2b(0x05 || iss || seed)</Chip>이 서명한 것으로 취급됩니다.
        </p>

        <h2>4. 회로 내부, 게이트의 무게</h2>
        <p>
          ‘JWT의 nonce가 임시 키에 묶여 있다’를 SNARK로 증명하려면, 회로 안에서 다음 일이
          모두 일어나야 합니다.
        </p>

        <ol>
          <li>JWT의 헤더/페이로드/서명 부분을 Base64URL로 디코드.</li>
          <li>RSA-2048 또는 ES256으로 서명 검증 (OP의 공개키 사용).</li>
          <li>JSON 페이로드 파싱: <code>iss</code>, <code>aud</code>, <code>sub</code>, <code>nonce</code>, <code>exp</code> 필드 위치 찾기.</li>
          <li>nonce = blake2b(eph_pk ‖ max_epoch ‖ randomness) 검증.</li>
          <li>address_seed = poseidon(iss ‖ aud ‖ sub ‖ salt) 검증.</li>
        </ol>

        <CodeBlock
          lang="text"
          filename="circuit-budget.txt"
          code={`zkLogin 회로 (BN254 위 Groth16, 2025 버전)
─────────────────────────────────────────────
total constraints   ≈ 2_000_000
  RSA-2048 verify   ≈ 1_200_000   (대부분의 비용)
  JWT base64 decode ≈   180_000
  JSON 위치 찾기    ≈   320_000
  poseidon × 4      ≈    20_000
  기타              ≈   280_000

증명 생성 시간      ≈ 3-6 s (32-thread CPU)
증명 크기           ≈ 256 bytes (Groth16)
검증 시간(체인)     ≈ 3 ms`}
        />

        <Callout variant="info" locale="ko">
          ‘RSA 검증’이 회로의 가장 큰 부분입니다. ECDSA(ES256) 기반 OP를 쓰면 회로가
          더 가벼워지지만, Google 등 주요 OP는 여전히 RS256(RSA)을 기본으로 씁니다. 이게
          zkLogin 회로가 무거운 가장 큰 이유.
        </Callout>

        <h2>5. 곡선 선택, 왜 BN254인가</h2>
        <p>
          Sui는 BN254 위에서 Groth16을 씁니다. BLS12-381이 보안적으로 더 강하지만 (≈ 128
          bits 대 128 bits이긴 한데 BN254는 attack 발전에 더 취약), 두 가지 이유로 BN254
          채택.
        </p>

        <ul>
          <li>
            <strong>증명 생성 속도.</strong> BN254가 BLS12-381보다 2-3배 빠른 증명 생성.
            zkLogin은 사용자의 브라우저나 모바일에서 증명을 만들어야 하니 지연이 결정적.
          </li>
          <li>
            <strong>Ethereum 호환성.</strong> 사전 컴파일된 BN254 페어링이 EVM에 있어
            zkLogin proof를 Ethereum 측에서도 검증 가능. 크로스체인 신원 사용 사례.
          </li>
        </ul>

        <p>
          향후 더 강한 보안이 필요해지면 BLS12-381로의 마이그레이션이 논의되고 있지만,
          현재(2026) 메인넷에서는 BN254가 표준.
        </p>

        <h2>6. 온체인 JWKS 회전</h2>
        <p>
          검증자가 회로 안에서 JWT 서명을 확인하려면 OP의 현재 공개키가 필요합니다. 구글
          및 다른 공급자들은 JWKS를 몇 주마다 회전시킵니다. Sui는 이걸 합의로 다룹니다.
        </p>

        <ul>
          <li>각 검증자가 JWKS 엔드포인트를 HTTPS로 독립적으로 가져옵니다.</li>
          <li>관찰 결과를 특수 합의 메시지로 발행합니다.</li>
          <li>같은 키 셋을 2f + 1 검증자가 보고하면, 그 셋이 프로토콜 상태에 정전화됩니다.</li>
          <li>옛 키는 폐기 기간 동안 유지해, 진행 중인 증명이 깨지지 않게 합니다.</li>
        </ul>

        <h2>7. 솔트 관리, 프로덕션 패턴</h2>
        <p>
          솔트가 zkLogin의 가장 운영적인 부분. 사용자의 OAuth 신원과 Sui 주소를 묶는
          단 하나의 비밀이라, 어떻게 보관하느냐가 곧 ‘복구 모델’을 정합니다. 실제로 쓰이는
          3가지 패턴.
        </p>

        <div className="not-prose grid grid-cols-1 md:grid-cols-3 gap-3 my-6">
          <div className="rounded-xl border border-accent-border bg-accent-bg p-4">
            <div className="text-[11px] font-mono uppercase text-accent2 mb-2">
              dApp이 보관
            </div>
            <p className="text-sm text-inkSoft leading-relaxed">
              dApp 백엔드가 <code>poseidon(user_id, app_secret)</code>로 솔트를 결정론적으로
              유도. 사용자가 자기 솔트를 모름. dApp이 사라지면 주소도 함께 사라짐.
            </p>
          </div>
          <div className="rounded-xl border border-good-border bg-good-bg p-4">
            <div className="text-[11px] font-mono uppercase text-good mb-2">
              Salt service
            </div>
            <p className="text-sm text-inkSoft leading-relaxed">
              Mysten 또는 제3자가 솔트를 보관. JWT를 보여주면 솔트를 돌려줌. dApp 독립적
              주소가 가능. 서비스 가용성이 단일 실패점.
            </p>
          </div>
          <div className="rounded-xl border border-warm-border bg-warm-bg p-4">
            <div className="text-[11px] font-mono uppercase text-warm mb-2">
              임계 분산
            </div>
            <p className="text-sm text-inkSoft leading-relaxed">
              솔트를 N조각으로 Shamir 비밀 분산, M개 모이면 복원. 여러 운영자가 함께 보관.
              가장 견고하지만 가장 복잡한 통합.
            </p>
          </div>
        </div>

        <h2>8. 위협 모델과 한계</h2>

        <div className="not-prose grid grid-cols-1 sm:grid-cols-2 gap-3 my-6">
          <ThreatCard ok title="OP 키 유출">
            OP의 서명 키가 새면, 공격자는 아무 사용자의 JWT를 위조할 수 있고, 그 OP에
            기반한 zkLogin 주소의 자금을 훔칠 수 있습니다. Sui는 OP의 키 회전을 빠르게
            수용하는 방식으로 완화합니다.
          </ThreatCard>
          <ThreatCard ok title="재생(replay)">
            intent 메시지는 임시 공개키, max_epoch, 트랜잭션에 묶여 있습니다. max_epoch
            이후의 재생은 무효입니다.
          </ThreatCard>
          <ThreatCard title="솔트 서비스 결탁" warn>
            악의적인 솔트 서비스가 트랜잭션에 서명할 수는 없지만, 주소 복구를 거부할 수는
            있습니다(솔트 반환 거부). 자기 보관 솔트를 쓰거나, 여러 공급자에 분산하세요.
          </ThreatCard>
          <ThreatCard title="JWT 유출" warn>
            악성 브라우저 확장 같은 경로로 JWT가 새면, 공격자가 max_epoch까지 증명을 만들
            수 있습니다. max_epoch을 짧게 가져가고 자주 회전하세요.
          </ThreatCard>
        </div>

        <h2>9. 비용</h2>
        <p>
          zkLogin 서명은 평범한 Ed25519 서명보다 약 5배 더 무겁고(증명과 JWT 메타데이터
          포함해서 약 5 kB), 검증자 한 명당 트랜잭션 검증에 약 3 ms가 더 듭니다. 실무에서는
          병목이 CPU가 아니라 대역폭입니다. 가스 가격에는 zkLogin 서명에 더 높은 바이트당
          승수를 반영해 두었습니다.
        </p>

        <Callout variant="good" locale="ko" title="요약">
          OAuth JWT, 임시 Ed25519 키쌍, 둘을 묶는 Groth16 증명. 검증자는 임시 서명을{" "}
          <code>blake2b(0x05 || iss || seed)</code>가 서명한 것으로 받아들입니다. 사용자는
          시드 문구 없이 암호학적으로 단단한 Sui 주소를 가지게 되고, 검증자는 상수 크기의
          서명을 받고, OAuth 공급자는 자금을 옮길 수 없습니다.
        </Callout>
      </PageShell>
    );
  }

  return (
    <PageShell
      locale="en"
      slug={slug}
      kicker="Chapter 10, Protocol"
      title="zkLogin, sign Sui transactions with OAuth"
      reading="13 min"
      intro={
        <>
          zkLogin is Sui's answer to the question "why do users need a seed phrase to send
          a transaction?". With a Groth16 zk-SNARK, a user signs in with Google (or any
          compatible OpenID Provider), and the resulting JWT is turned into a Sui
          signature that validators accept, without leaking the user's OAuth identity on
          chain. This chapter unpacks the circuit and the protocol that wraps it.
        </>
      }
    >
      <ZkLoginFlow locale="en" />

      <h2>1. What problem does zkLogin solve?</h2>
      <p>
        Every wallet on every chain assumes the user holds a private key. Onboarding cost
        is dominated by the seed phrase: writing it down, storing it safely, recovering
        it when lost. Bridging Web2 users through that funnel kills conversion rates.
      </p>

      <p>
        zkLogin trades the seed phrase for a federation-of-OIDC story. The user's Google
        account is the authentication factor. The Sui address is derived deterministically,
        signatures are produced ephemerally, and the user never sees a recovery phrase.
      </p>

      <Callout variant="key" locale="en">
        zkLogin is <strong>self-custodial</strong>. The OpenID Provider can revoke the
        user's account, but it cannot move their funds. The salt service can rate-limit
        them, but it cannot sign for them. The only credential a transaction needs is an
        ephemeral key the user proves control of via a SNARK.
      </Callout>

      <h2>2. The cryptographic ingredients</h2>
      <ul>
        <li>
          <strong>An OpenID Provider (OP)</strong>, Google, Facebook, Twitch, Apple,
          Kakao, etc. The OP issues signed JWTs.
        </li>
        <li>
          <strong>An ephemeral Ed25519 keypair</strong>, generated client-side for the
          session, valid until a chosen <Chip mono>max_epoch</Chip>.
        </li>
        <li>
          <strong>A user salt</strong>, 16 random bytes that scope the address to a
          user-controlled secret in addition to their Google account.
        </li>
        <li>
          <strong>The zkLogin circuit</strong>, a Groth16 SNARK over BN254 that proves the
          JWT and the ephemeral key are bound together without revealing the JWT's claims.
        </li>
        <li>
          <strong>The OP's JWKS</strong>, public keys validators fetch out-of-band and
          cache on-chain to verify the JWT signature inside the circuit.
        </li>
      </ul>

      <h2>3. The flow in detail</h2>

      <h3>Step 1, ephemeral key and nonce</h3>
      <p>
        The wallet generates a fresh Ed25519 keypair. It computes a nonce that commits to
        the public key, an expiration epoch, and a piece of randomness.
      </p>

      <CodeBlock
        lang="typescript"
        code={`const eph = Ed25519Keypair.generate();
const maxEpoch = currentEpoch + 4;     // valid for ~4 days
const randomness = generateRandomness();   // 16 bytes

const nonce = generateNonce(eph.getPublicKey(), maxEpoch, randomness);
// = base64url( blake2b( ephPk || maxEpoch || randomness ) )`}
      />

      <h3>Step 2, OAuth login</h3>
      <p>
        The wallet redirects the user to the OP's authorization endpoint with the nonce
        included. The user authenticates. The OP returns a JWT whose{" "}
        <Chip mono>nonce</Chip> field equals the one we computed. This step is the same
        OAuth flow you would use for any Web2 login.
      </p>

      <CodeBlock
        lang="json"
        filename="decoded JWT"
        code={`{
  "iss":   "https://accounts.google.com",
  "aud":   "<your-app-client-id>",
  "sub":   "1234567890",        // stable user id within iss + aud
  "nonce": "<our-nonce>",
  "iat":   1748460000,
  "exp":   1748463600
}`}
      />

      <h3>Step 3, salt and address seed</h3>
      <p>
        The wallet looks up the user's 16-byte salt, from a salt service or a
        self-custodied store. Then it computes:
      </p>

      <CodeBlock
        lang="typescript"
        code={`const seed = poseidon([sub, iss, aud, salt]) % BN254_FIELD_ORDER;
const address = blake2b(0x05 || iss_bytes_len || iss || seed_bytes);  // 32 bytes`}
      />

      <p>
        Two users with the same Google account but different salts get different Sui
        addresses. The salt is never on chain. It is a local secret that bonds the OAuth
        identity to a specific Sui identity.
      </p>

      <Callout variant="warn" locale="en">
        Lose the salt and you cannot recover the address from the OAuth identity alone.
        Salt services exist (Mysten runs one). Self-custody is possible. Most production
        dApps pick one and stick with it. The user should not need to know.
      </Callout>

      <h3>Step 4, the SNARK</h3>
      <p>Here is where the cryptographic heavy lifting happens. The Groth16 circuit takes:</p>

      <ul>
        <li><em>private witness</em>: the full JWT, the user salt, the JWT signature.</li>
        <li><em>public inputs</em>: iss, aud, the ephemeral pubkey, the max_epoch, the address seed, the JWT's expiration, and a hash of the parsed claims.</li>
      </ul>

      <p>It proves all of the following at once.</p>

      <ol>
        <li>The JWT was signed by the OP, verified using the JWKS public key indexed by the JWT's <Chip mono>kid</Chip>.</li>
        <li>The JWT's <Chip mono>nonce</Chip> field is the blake2b of (eph_pk, max_epoch, randomness).</li>
        <li>The address seed is the poseidon hash of (sub, iss, aud, salt).</li>
        <li>The JWT's expiration matches what we published as public input.</li>
      </ol>

      <p>
        The proof is about 5 kB. Verifying it takes about 3 ms on a validator's CPU. The
        circuit is fixed at the protocol level. Only Mysten's trusted-setup output is
        permitted for verification.
      </p>

      <h3>Step 5, the on-chain signature</h3>
      <p>
        The user signs the transaction's intent message with the ephemeral key. The
        combined signature payload sent on chain is:
      </p>

      <CodeBlock
        lang="rust"
        filename="conceptual"
        code={`struct ZkLoginSignature {
    flag: 0x05,
    eph_sig: Ed25519Signature,
    eph_pk:  Ed25519PublicKey,
    max_epoch: u64,
    jwt_iss: String,
    iss_pk_id: Bytes,     // kid of the JWKS key
    address_seed: BN254Scalar,
    proof: Groth16Proof,
    user_signature: UserSignature,
}`}
      />

      <p>
        Validators verify three things. The ephemeral signature matches the intent. The
        proof is valid for the public inputs. The current epoch is less than max_epoch.
        If all hold, the transaction is treated as signed by{" "}
        <Chip mono>address = blake2b(0x05 || iss || seed)</Chip>.
      </p>

      <h2>4. Inside the circuit, gate budget</h2>
      <p>
        Proving "the JWT's nonce binds to this ephemeral key" inside a SNARK
        requires all of the following inside the circuit.
      </p>

      <ol>
        <li>Base64URL-decode the JWT's header, payload, signature.</li>
        <li>Verify RSA-2048 or ES256 against the OP's public key.</li>
        <li>Parse the JSON payload: locate <code>iss</code>, <code>aud</code>, <code>sub</code>, <code>nonce</code>, <code>exp</code>.</li>
        <li>Check nonce = blake2b(eph_pk ‖ max_epoch ‖ randomness).</li>
        <li>Check address_seed = poseidon(iss ‖ aud ‖ sub ‖ salt).</li>
      </ol>

      <CodeBlock
        lang="text"
        filename="circuit-budget.txt"
        code={`zkLogin circuit (Groth16 over BN254, 2025 edition)
──────────────────────────────────────────────────
total constraints   ≈ 2_000_000
  RSA-2048 verify   ≈ 1_200_000   (the dominant cost)
  JWT base64 decode ≈   180_000
  JSON locate       ≈   320_000
  poseidon × 4      ≈    20_000
  misc              ≈   280_000

proof generation    ≈ 3-6 s (32-thread CPU)
proof size          ≈ 256 bytes (Groth16)
on-chain verify     ≈ 3 ms`}
      />

      <Callout variant="info" locale="en">
        RSA verification is the bulk of the circuit. An ES256 (ECDSA) OP would
        be lighter, but Google and the other major OPs still default to RS256
        (RSA). That is the single biggest reason the zkLogin circuit is heavy.
      </Callout>

      <h2>5. Curve choice, why BN254</h2>
      <p>
        Sui uses Groth16 over BN254. BLS12-381 is cryptographically stronger
        (about 128 vs ~110 bits in the face of recent attacks), but Sui chose
        BN254 for two reasons.
      </p>

      <ul>
        <li>
          <strong>Proof generation speed.</strong> BN254 is 2-3× faster than
          BLS12-381 to prove. zkLogin runs the prover in the user's browser or
          phone, so latency is the constraint that matters most.
        </li>
        <li>
          <strong>Ethereum compatibility.</strong> EVM precompiles for BN254
          pairings exist, so a zkLogin proof can also be verified on Ethereum.
          Useful for cross-chain identity stories.
        </li>
      </ul>

      <p>
        A migration to BLS12-381 is on the long-term roadmap if the security
        gap grows. Today (2026) the mainnet standard is BN254.
      </p>

      <h2>6. On-chain JWKS rotation</h2>
      <p>
        For validators to verify the JWT signature inside the proof, they need the OP's
        current public keys. Google and the other providers rotate their JWKS every few
        weeks. Sui handles this via consensus.
      </p>

      <ul>
        <li>Each validator independently fetches the JWKS endpoints over HTTPS.</li>
        <li>They publish what they observe as a special consensus message.</li>
        <li>When 2f + 1 validators report the same key set, the set is canonicalized into the protocol's state.</li>
        <li>Old keys are kept around for a deprecation window so in-flight proofs do not break.</li>
      </ul>

      <h2>7. Salt management in production</h2>
      <p>
        Salt is the most operational piece of zkLogin. It is the single secret
        binding an OAuth identity to a Sui address, so where it lives defines
        the recovery model. Three patterns in practice.
      </p>

      <div className="not-prose grid grid-cols-1 md:grid-cols-3 gap-3 my-6">
        <div className="rounded-xl border border-accent-border bg-accent-bg p-4">
          <div className="text-[11px] font-mono uppercase text-accent2 mb-2">
            dApp-owned
          </div>
          <p className="text-sm text-inkSoft leading-relaxed">
            The dApp backend derives salt deterministically as
            <code> poseidon(user_id, app_secret)</code>. User never sees it.
            If the dApp dies, the address goes with it.
          </p>
        </div>
        <div className="rounded-xl border border-good-border bg-good-bg p-4">
          <div className="text-[11px] font-mono uppercase text-good mb-2">
            Salt service
          </div>
          <p className="text-sm text-inkSoft leading-relaxed">
            Mysten or a third party stores salts. Present a JWT, get the salt.
            dApp-independent addresses. Single point of failure for liveness.
          </p>
        </div>
        <div className="rounded-xl border border-warm-border bg-warm-bg p-4">
          <div className="text-[11px] font-mono uppercase text-warm mb-2">
            Threshold-split
          </div>
          <p className="text-sm text-inkSoft leading-relaxed">
            Shamir-split the salt across N operators, recover with M. Most
            resilient, hardest to integrate.
          </p>
        </div>
      </div>

      <h2>8. Threat model and limits</h2>

      <div className="not-prose grid grid-cols-1 sm:grid-cols-2 gap-3 my-6">
        <ThreatCard ok title="OP key compromise">
          If the OP's signing key leaks, the attacker can mint JWTs for any user and so
          steal funds from any zkLogin address backed by that OP. Sui mitigates by
          accepting JWKS rotation quickly when the OP rolls keys.
        </ThreatCard>
        <ThreatCard ok title="Replay">
          The intent message is bound to the ephemeral pubkey, the max_epoch, and the
          transaction. Replays past max_epoch are invalid.
        </ThreatCard>
        <ThreatCard title="Salt-service collusion" warn>
          A malicious salt service cannot sign transactions, but it can deny address
          recovery (refuse to return the salt). Use a self-custodied salt or split it
          across providers.
        </ThreatCard>
        <ThreatCard title="JWT exfiltration" warn>
          A leaked JWT (e.g. via a malicious browser extension) lets an attacker create a
          proof until max_epoch. Use short max_epoch values and rotate often.
        </ThreatCard>
      </div>

      <h2>9. The cost</h2>
      <p>
        zkLogin signatures are around 5x heavier than vanilla Ed25519 signatures (proof
        plus JWT metadata is about 5 kB), and verification adds about 3 ms per transaction
        on a typical validator. In practice the bottleneck is bandwidth, not CPU. Gas
        pricing accounts for this with a higher per-byte multiplier on zkLogin signatures.
      </p>

      <Callout variant="good" locale="en" title="Recap">
        OAuth JWT, ephemeral Ed25519 keypair, Groth16 proof binding the two. The
        ephemeral signature is accepted on chain as if it came from{" "}
        <code>blake2b(0x05 || iss || seed)</code>. The user gets a self-custodial Sui
        address with no seed phrase, validators get a constant-size signature, and the
        OAuth provider cannot move funds.
      </Callout>
    </PageShell>
  );
}

function ThreatCard({
  title,
  children,
  ok,
  warn,
}: {
  title: string;
  children: React.ReactNode;
  ok?: boolean;
  warn?: boolean;
}) {
  return (
    <div
      className={
        "rounded-xl border p-4 " +
        (warn
          ? "border-warn-border bg-warn-bg"
          : ok
            ? "border-good-border bg-good-bg"
            : "border-line bg-surface-soft")
      }
    >
      <div
        className={
          "text-xs font-mono uppercase tracking-wider mb-1 " +
          (warn ? "text-warn" : "text-good")
        }
      >
        {title}
      </div>
      <p className="text-sm text-inkSoft leading-relaxed">{children}</p>
    </div>
  );
}
