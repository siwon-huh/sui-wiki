import { PageShell } from "@/components/page-shell";
import { CodeBlock } from "@/components/code-block";
import { Callout } from "@/components/callout";
import { Chip } from "@/components/chip";
import { MultisigComposer } from "@/components/diagram/multisig-composer";
import type { Locale } from "@/i18n/locale";

const slug = "/account-abstraction";

export function AccountAbstractionArticle({ locale }: { locale: Locale }) {
  if (locale === "ko") {
    return (
      <PageShell
        locale="ko"
        slug={slug}
        kicker="프론티어"
        title="처음부터 계정 추상화"
        reading="12분"
        intro={
          <>
            이더리움은 ‘외부 소유 계정(EOA)이 곧 한 사람의 키’라는 가정 위에 세워졌고,
            EIP-4337과 EIP-7702가 그 가정을 뒤집는 데 수년이 걸렸습니다. Sui는 같은 문제를
            <em> 처음부터</em> 다르게 풀었습니다. 멀티시그, zkLogin, 스폰서 트랜잭션, 패스키
            서명까지 이미 프로토콜 1급 객체로 들어가 있습니다. 이 챕터는 그 모든 게 어떻게
            합쳐져 ‘이미 계정 추상화’가 됐는지 풀어 봅니다.
          </>
        }
      >
        <h2>1. 이더리움이 ERC-4337에서 풀려고 했던 것</h2>
        <p>
          ERC-4337은 EVM 위에 ‘UserOperation’이라는 새 트랜잭션 종류를 얹어, 다음 세 가지를
          가능하게 합니다.
        </p>
        <ul>
          <li>키가 아니라 컨트랙트가 서명을 검증한다. 멀티시그, 패스키, 사회적 복구 등이 가능.</li>
          <li>제3자가 가스를 대신 낼 수 있다(paymaster).</li>
          <li>한 의도에 여러 호출을 묶어 atomic하게 실행한다.</li>
        </ul>
        <p>
          ERC-4337은 이걸 ‘별도의 mempool과 bundler 네트워크’를 만들어서 풀었습니다. EVM
          본체를 건드리지 않은 대가로, 인프라가 통째로 추가됩니다. EIP-7702는 일반
          EOA가 자기 코드를 일시적으로 갖게 해서 한 단계 더 단순화하는 시도고요.
        </p>

        <h2>2. Sui가 이미 가지고 있는 것</h2>
        <p>
          ERC-4337이 풀려고 한 세 가지를 Sui는 별도 인프라 없이 프로토콜 단에서 제공합니다.
        </p>

        <div className="not-prose my-6 grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Feature title="6가지 서명 방식" desc="Ed25519, Secp256k1, Secp256r1(패스키 호환), 멀티시그, zkLogin, WebAuthn 패스키. 모두 같은 32바이트 주소 모양으로 해시." />
          <Feature title="멀티시그가 프리미티브" desc="공개키 + 가중치 + 임계값 조합의 해시가 주소. 스마트 컨트랙트 없이 검증자가 직접 서명을 합산해 확인." />
          <Feature title="스폰서 트랜잭션" desc="sender와 gas-payer가 별개. 같은 트랜잭션에 두 서명이 함께 실리는 게 1급 형식." />
          <Feature title="PTB" desc="한 의도에 명령 여러 개. 결과를 다음 명령으로 흘려보내며 atomic." />
          <Feature title="zkLogin" desc="OAuth → Groth16 → Sui 주소. 시드 문구 없는 자기 보관 계정." />
          <Feature title="passkey 서명" desc="기기에 박힌 WebAuthn P-256 키로 Sui 트랜잭션에 직접 서명. flag 0x06." />
        </div>

        <MultisigComposer locale="ko" />

        <h2>3. ‘account contract’가 아니라 ‘signing scheme’</h2>
        <p>
          이더리움 4337은 ‘계정 = 컨트랙트’라는 답을 골랐습니다. 그래서 코드의 자유도가 큽니다.
          어떤 서명 방식이든 구현 가능하고, 자체 청구 로직, 자체 fee discount, 어떤 권한 정책도
          짤 수 있습니다. 대가는 가스와 복잡성. ‘이 계정 컨트랙트가 안전한가’가 새 검토 대상.
        </p>
        <p>
          Sui는 거꾸로 갑니다. 서명 방식 자체를 프로토콜이 정해 두고, 계정은 그 결과의 해시일
          뿐입니다. 자유도가 줄지만, ‘검증’ 비용이 모든 계정에서 동일하고, 새 계정 만들기에
          가스가 들지 않습니다. 6가지 방식 안에서 조합으로 풍부한 표현이 가능합니다.
        </p>

        <Callout variant="key" locale="ko">
          멀티시그의 한 슬롯이 zkLogin일 수 있고, 그 zkLogin의 인증 요소가 다시 패스키일 수
          있습니다. ‘구글 + 디바이스 + 백업 키’의 2-of-3 임계 서명이 컨트랙트 한 줄 없이
          완성됩니다.
        </Callout>

        <h2>4. 한 번에 보는: 사용자 온보딩 시나리오</h2>
        <p>
          UX 관점에서 ‘이상적인 Web2 사용자’가 Sui에 진입하는 모습.
        </p>
        <ol>
          <li>
            dApp 페이지에서 ‘Google로 계속’ 클릭. 구글 OAuth가 떴다가 닫힘.
          </li>
          <li>
            클라이언트가 임시 Ed25519 키를 만들고, zkLogin proof를 백엔드에서 받음.
          </li>
          <li>
            dApp이 첫 트랜잭션의 가스를 <em>sponsor</em>로 결제. 사용자에게 SUI가 없어도 첫
            트랜잭션이 나감.
          </li>
          <li>
            (선택) ‘백업 패스키 추가’ 흐름이 등장. 디바이스 패스키를 멀티시그의 두 번째
            슬롯으로 등록. zkLogin과 패스키 2-of-2.
          </li>
          <li>
            구글 계정을 잃어도 패스키로 자금 복구 가능.
          </li>
        </ol>

        <CodeBlock
          lang="typescript"
          filename="zk + passkey 멀티시그.ts"
          code={`import { MultiSigPublicKey } from "@mysten/sui/multisig";
import { ZkLoginPublicIdentifier } from "@mysten/sui/zklogin";
import { PasskeyPublicKey }       from "@mysten/sui/keypairs/passkey";

const zk      = ZkLoginPublicIdentifier.fromProof(proof, addressSeed, iss);
const passkey = await PasskeyPublicKey.create();   // WebAuthn에서 받음

const ms = MultiSigPublicKey.fromPublicKeys({
  threshold: 2,
  publicKeys: [
    { publicKey: zk,      weight: 1 },
    { publicKey: passkey, weight: 1 },
  ],
});

console.log(ms.toSuiAddress());   // 0x42aa…
// 트랜잭션은 두 서명을 모아 ms.combinePartialSignatures([...]) 로 결합`}
        />

        <h2>5. 스폰서가 풀어 주는 UX</h2>
        <p>
          ERC-4337의 paymaster와 같은 일을 Sui에서는 ‘스폰서 트랜잭션’이 합니다. 흐름은 다음
          처럼 두 파트로 갈라집니다.
        </p>

        <ol>
          <li>
            <strong>사용자(sender):</strong> 트랜잭션 의도(intent)에 서명. PTB 명령과 입력
            객체만 정함. 가스는 비워 둠.
          </li>
          <li>
            <strong>스폰서(gas-payer):</strong> 자기 가스 코인을 결제로 끼우고 같은 트랜잭션에
            서명. 풀노드에 둘 다 함께 제출.
          </li>
        </ol>

        <CodeBlock
          lang="typescript"
          filename="sponsor-flow.ts"
          code={`// 사용자
const tx = new Transaction();
tx.setSender(USER);
tx.transferObjects([nft], tx.pure.address(RECIPIENT));
const txBytes = await tx.build({ client, onlyTransactionKind: true });
const userSig = await userKey.signTransaction(txBytes);

// 서버(스폰서)
const sponsoredTx = Transaction.fromKind(txBytes);
sponsoredTx.setSender(USER);
sponsoredTx.setGasOwner(SPONSOR);
sponsoredTx.setGasPayment([SPONSOR_GAS_COIN_REF]);
const sponsorSig = await sponsorKey.signTransaction(
  await sponsoredTx.build({ client }),
);

// 실행
await client.executeTransactionBlock({
  transactionBlock: await sponsoredTx.build({ client }),
  signature: [userSig, sponsorSig],
});`}
        />

        <p>
          이게 가능한 이유는 가스를 ‘balance’가 아니라 ‘특정 객체 + 한도’로 다루기 때문입니다.
          누가 그 객체를 들고 있느냐가 누가 결제할지를 결정합니다.
        </p>

        <h2>6. 세션 키와 dApp 권한</h2>
        <p>
          dApp이 ‘한 시간 동안 이 게임 모듈의 함수만 자동 호출 가능’ 같은 제한된 권한이
          필요하면, Sui에서는 <strong>임시 키 + 멀티시그 슬롯</strong> 조합으로 풉니다.
        </p>

        <ol>
          <li>dApp이 임시 Ed25519 키를 생성.</li>
          <li>
            사용자는 ‘본인 키 + 임시 키’의 멀티시그를 만들고, 자산을 그 멀티시그 주소로 이동.
          </li>
          <li>
            dApp은 임시 키만으로 ‘일부 함수’에 대해 서명을 만듭니다. 사용자가 위험한 작업을
            할 때만 본인 키를 추가로 끼웁니다.
          </li>
        </ol>

        <p>
          이건 EVM의 ‘session key’와 같은 일을 별도 컨트랙트 없이 합니다. 본질적으로
          멀티시그의 가중치를 권한 매트릭스처럼 운영하는 거죠. 더 정교한 권한이 필요하면
          앞단에 Move 모듈을 끼우면 됩니다.
        </p>

        <h2>7. EIP-7702와 Sui의 비교</h2>
        <p>
          EIP-7702는 EOA가 자기 코드를 일시적으로 갖게 해서 ‘평소엔 EOA, 필요할 땐 스마트
          계정’을 만듭니다. Sui에는 EOA가 없습니다. 모든 주소가 ‘서명 방식의 해시’이고,
          그 ‘서명 방식’ 안에 멀티시그·zkLogin·패스키가 이미 들어 있어서 ‘일시적 업그레이드’가
          필요한 상황이 거의 없습니다.
        </p>

        <Callout variant="info" locale="ko">
          EIP-7702가 풀려는 가장 큰 케이스는 ‘기존 EOA를 그대로 둔 채 dApp UX를 좋게 만들기’.
          Sui에서는 비슷한 상황을 ‘새 멀티시그 주소를 만들고 자산을 옮기는 비용이 거의
          0’이라는 점으로 풉니다.
        </Callout>

        <h2>8. 정책 함수: Move로 짠 ‘계정 컨트랙트’</h2>
        <p>
          그래도 ‘진짜 컨트랙트 계정’이 필요하면, Move 모듈로 만든 vault 객체를 ‘논리적
          계정’으로 쓸 수 있습니다.
        </p>

        <CodeBlock
          lang="move"
          code={`module accounts::vault {
    public struct Vault has key {
        id: UID,
        owners: VecSet<address>,
        threshold: u8,
        nonce: u64,
        // 자산은 동적 필드로 부착
    }

    public fun execute(
        v: &mut Vault,
        intent: Intent,
        sigs: vector<vector<u8>>,
        ctx: &mut TxContext,
    ) {
        verify_threshold(&v.owners, v.threshold, &intent, &sigs);
        v.nonce = v.nonce + 1;
        dispatch(v, intent, ctx);
    }
}`}
        />

        <p>
          핵심은 Sui에서는 이걸 만들 <em>의무</em>가 없다는 것. 일반적인 멀티시그로 충분하고,
          정말 사용자 정의 정책(시간 잠금, 일 한도, 모듈별 화이트리스트)이 필요할 때만
          이런 vault 패턴을 도입합니다.
        </p>

        <Callout variant="good" locale="ko" title="요약">
          Sui의 계정 모델은 ‘여섯 가지 서명 방식 + 멀티시그 조합’과 ‘스폰서 트랜잭션’과
          ‘PTB의 원자성’이 더해진 결과로 이미 계정 추상화입니다. EIP-4337이 컨트랙트와 새
          mempool로 풀려던 일을 별도 인프라 없이 합니다. ‘진짜 컨트랙트 계정’이 정말 필요한
          순간(정밀한 정책)에는 Move vault 패턴이 답이지만, 대부분은 멀티시그 + zkLogin +
          스폰서로 충분합니다.
        </Callout>
      </PageShell>
    );
  }

  return (
    <PageShell
      locale="en"
      slug={slug}
      kicker="Frontier"
      title="Account abstraction by construction"
      reading="12 min"
      intro={
        <>
          Ethereum was built on the assumption that an Externally Owned Account is a
          person's key. EIP-4337 and EIP-7702 took years to chip away at that. Sui
          answered the same questions from the start. Multisig, zkLogin, sponsored
          transactions, passkey signing are already first-class protocol features. This
          chapter walks through how those add up to "already account-abstracted".
        </>
      }
    >
      <h2>1. What ERC-4337 was trying to fix</h2>
      <p>
        ERC-4337 layered a new transaction kind called UserOperation on top of EVM to
        enable three things.
      </p>
      <ul>
        <li>Signature verification by a contract, not a key. Multisig, passkeys, social recovery.</li>
        <li>Gas paid by a third party (paymasters).</li>
        <li>One intent, many calls, executed atomically.</li>
      </ul>
      <p>
        ERC-4337 solved this with a separate mempool and a bundler network. It avoided
        touching EVM proper, but at the cost of adding entire infrastructure. EIP-7702
        is a separate attempt that lets a regular EOA take on contract code temporarily,
        simplifying things by one step.
      </p>

      <h2>2. What Sui already has</h2>
      <p>
        Sui provides those three things at the protocol level, no extra infrastructure.
      </p>

      <div className="not-prose my-6 grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Feature title="Six signing schemes"      desc="Ed25519, Secp256k1, Secp256r1 (passkey-compatible), multisig, zkLogin, WebAuthn passkey. All hash to the same 32-byte address shape." />
        <Feature title="Multisig as primitive"    desc="The hash of (pubkeys + weights + threshold) is an address. No smart contract. Validators verify the combined signature directly." />
        <Feature title="Sponsored transactions"   desc="Sender and gas payer are separate. Two signatures riding the same transaction is a first-class format." />
        <Feature title="PTB"                       desc="One intent, many commands, results piped between them, atomic execution." />
        <Feature title="zkLogin"                  desc="OAuth to Groth16 to Sui address. Self-custodial accounts with no seed phrase." />
        <Feature title="Passkey signatures"       desc="Sign Sui transactions directly with a device-bound WebAuthn P-256 key. Flag 0x06." />
      </div>

      <MultisigComposer locale="en" />

      <h2>3. Not "account contract", but "signing scheme"</h2>
      <p>
        Ethereum 4337 chose "account = contract" as the answer. That gives you maximal
        code flexibility. Any signature scheme, custom billing, custom policy. The price
        is gas and complexity. "Is this account contract safe?" is a fresh thing to
        audit.
      </p>
      <p>
        Sui goes the other way. The protocol defines the signing schemes, and the
        account is just the hash of the output. Less flexibility, but verification cost
        is uniform across all accounts and creating new accounts costs nothing. The
        composition space across six schemes is still rich.
      </p>

      <Callout variant="key" locale="en">
        One multisig slot can be a zkLogin identity, and that zkLogin can be backed by a
        passkey. "Google plus device plus backup key, 2-of-3" is achievable with zero
        contract code.
      </Callout>

      <h2>4. In one shot, a user onboarding scenario</h2>
      <p>
        From a UX perspective, the ideal Web2 user's entry into Sui.
      </p>
      <ol>
        <li>"Continue with Google" on the dApp page. Google OAuth opens, closes.</li>
        <li>Client generates an ephemeral Ed25519 key and fetches a zkLogin proof.</li>
        <li>
          The dApp <em>sponsors</em> the user's first transaction. No SUI required to
          start.
        </li>
        <li>
          (Optional) "Add backup passkey" flow appears. Register the device passkey as
          the second slot of a multisig. zkLogin and passkey, 2-of-2.
        </li>
        <li>Losing Google access still allows recovery via the passkey.</li>
      </ol>

      <CodeBlock
        lang="typescript"
        filename="zk + passkey multisig.ts"
        code={`import { MultiSigPublicKey } from "@mysten/sui/multisig";
import { ZkLoginPublicIdentifier } from "@mysten/sui/zklogin";
import { PasskeyPublicKey }       from "@mysten/sui/keypairs/passkey";

const zk      = ZkLoginPublicIdentifier.fromProof(proof, addressSeed, iss);
const passkey = await PasskeyPublicKey.create();   // via WebAuthn

const ms = MultiSigPublicKey.fromPublicKeys({
  threshold: 2,
  publicKeys: [
    { publicKey: zk,      weight: 1 },
    { publicKey: passkey, weight: 1 },
  ],
});

console.log(ms.toSuiAddress());   // 0x42aa…
// Transactions combine both signatures via ms.combinePartialSignatures([...])`}
      />

      <h2>5. UX unlocks from sponsorship</h2>
      <p>
        What ERC-4337's paymaster does, Sui's sponsored transactions do. The flow has
        two parts.
      </p>

      <ol>
        <li>
          <strong>User (sender):</strong> signs the transaction's intent. PTB commands
          and input objects. Gas left blank.
        </li>
        <li>
          <strong>Sponsor (gas-payer):</strong> attaches a gas coin and signs the same
          transaction. Both signatures travel to a full node.
        </li>
      </ol>

      <CodeBlock
        lang="typescript"
        filename="sponsor-flow.ts"
        code={`// user
const tx = new Transaction();
tx.setSender(USER);
tx.transferObjects([nft], tx.pure.address(RECIPIENT));
const txBytes = await tx.build({ client, onlyTransactionKind: true });
const userSig = await userKey.signTransaction(txBytes);

// backend (sponsor)
const sponsoredTx = Transaction.fromKind(txBytes);
sponsoredTx.setSender(USER);
sponsoredTx.setGasOwner(SPONSOR);
sponsoredTx.setGasPayment([SPONSOR_GAS_COIN_REF]);
const sponsorSig = await sponsorKey.signTransaction(
  await sponsoredTx.build({ client }),
);

// execute
await client.executeTransactionBlock({
  transactionBlock: await sponsoredTx.build({ client }),
  signature: [userSig, sponsorSig],
});`}
      />

      <p>
        This works because gas is a specific object plus a budget, not a balance. Who
        holds the object decides who pays.
      </p>

      <h2>6. Session keys and per-dApp permissions</h2>
      <p>
        When a dApp needs limited authority like "auto-call this game module's functions
        for one hour", Sui solves it with <strong>ephemeral keys plus a multisig
        slot</strong>.
      </p>

      <ol>
        <li>dApp generates an ephemeral Ed25519 key.</li>
        <li>
          User creates a multisig of "user key + ephemeral key" and moves assets to that
          multisig address.
        </li>
        <li>
          The dApp signs "allowed" calls with just the ephemeral key. Riskier operations
          require both signatures.
        </li>
      </ol>

      <p>
        This does the same thing as EVM "session keys" without a separate contract. It is
        running the multisig's weights as a permission matrix. For sharper policy, layer
        a Move module in front.
      </p>

      <h2>7. EIP-7702 vs Sui</h2>
      <p>
        EIP-7702 lets an EOA take on its own code temporarily, so "usually EOA, smart
        account when needed". Sui has no EOAs. Every address is a hash of a signing
        scheme, and the schemes already include multisig, zkLogin, passkeys, so the
        "temporary upgrade" case rarely surfaces.
      </p>

      <Callout variant="info" locale="en">
        EIP-7702's headline use case is "make existing EOAs UX-pleasant without breaking
        them". Sui addresses the same with "spinning up a new multisig address costs
        nearly nothing, move assets to it".
      </Callout>

      <h2>8. Policy functions, the Move way</h2>
      <p>
        When you really do need a "contract account", a Move vault object becomes the
        logical account.
      </p>

      <CodeBlock
        lang="move"
        code={`module accounts::vault {
    public struct Vault has key {
        id: UID,
        owners: VecSet<address>,
        threshold: u8,
        nonce: u64,
        // assets attached as dynamic fields
    }

    public fun execute(
        v: &mut Vault,
        intent: Intent,
        sigs: vector<vector<u8>>,
        ctx: &mut TxContext,
    ) {
        verify_threshold(&v.owners, v.threshold, &intent, &sigs);
        v.nonce = v.nonce + 1;
        dispatch(v, intent, ctx);
    }
}`}
      />

      <p>
        The point is that on Sui you do not <em>have</em> to build one. A regular
        multisig already gets you most of the way. Vault patterns appear only when you
        need real custom policy (time locks, daily limits, module whitelists).
      </p>

      <Callout variant="good" locale="en" title="Recap">
        Sui's account model is "six signing schemes plus multisig composition plus
        sponsored transactions plus PTB atomicity", and it adds up to account abstraction
        without the contracts or the new mempool. When you genuinely need bespoke policy,
        a Move vault pattern fits. For everything else, multisig + zkLogin + sponsors is
        the whole story.
      </Callout>
    </PageShell>
  );
}

function Feature({ title, desc }: { title: string; desc: string }) {
  return (
    <div className="rounded-xl border border-line bg-surface-soft p-4">
      <div className="text-ink font-semibold text-sm mb-1">{title}</div>
      <p className="text-sm text-muted leading-relaxed">{desc}</p>
    </div>
  );
}
