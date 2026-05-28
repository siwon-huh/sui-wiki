import { PageShell } from "@/components/page-shell";
import { CodeBlock } from "@/components/code-block";
import { Callout } from "@/components/callout";
import { Chip } from "@/components/chip";
import { AddressDerivation } from "@/components/diagram/address-derive";
import { ZkLoginFlow } from "@/components/diagram/zklogin-flow";
import type { Locale } from "@/i18n/locale";

const slug = "/wallet-seed-phrase";

export function WalletSeedArticle({ locale }: { locale: Locale }) {
  if (locale === "ko") {
    return (
      <PageShell
        locale="ko"
        slug={slug}
        kicker="02화, 기초"
        title="지갑, 시드, 그리고 zkLogin"
        reading="9분"
        intro={
          <>
            이더리움에서 개인키는 256비트 숫자이고, 주소는 그 keccak 해시의 끝 20바이트입니다.
            Sui도 거의 같은 모양이지만 차이가 셋 있습니다. ‘개인키’가 가질 수 있는 모습이
            여섯 가지이고, 주소는 32바이트이고, 그중 한 가지 방법은 시드 문구가 아니라
            구글 로그인에서 출발합니다.
          </>
        }
      >
        <h2>1. 시드 문구에서 키쌍으로</h2>
        <p>
          기본 Sui 지갑은 비트코인, 이더리움 지갑과 똑같이 BIP-39 mnemonic에서 시작합니다.
          mnemonic은 PBKDF2로 512비트 seed가 되고, seed는 SLIP-10(Ed25519용) 또는
          BIP-32(Secp256k1, Secp256r1용)를 거쳐 키들의 결정론적 트리가 됩니다.
        </p>

        <CodeBlock
          lang="typescript"
          filename="derive.ts"
          code={`import { Ed25519Keypair } from "@mysten/sui/keypairs/ed25519";

const MNEMONIC =
  "abandon ability able about above absent absorb abstract …";

// Sui SLIP-10 경로: m/44'/784'/account'/change'/address'
const keypair = Ed25519Keypair.deriveKeypair(
  MNEMONIC,
  "m/44'/784'/0'/0'/0'"  // coin type 784 = SUI
);

console.log(keypair.getPublicKey().toSuiAddress());
// 0x9c7d…f3a2`}
        />

        <p>
          기억해 두면 좋은 두 가지. coin type <Chip mono tone="accent">784</Chip>는
          SLIP-44에 공식 등록된 번호로 모든 공식 지갑이 쓰고 있습니다. 그리고 Sui의
          기본 키 방식은 Ed25519입니다. Secp256k1을 쓰는 이더리움 지갑과는 다릅니다.
          둘 다 지원되지만, 잘못된 방식으로 유도하면 완전히 다른 주소가 나옵니다.
        </p>

        <h2>2. 여섯 가지 키 방식, 한 가지 주소 모양</h2>
        <p>
          Sui 주소는 모두 정확히 32바이트입니다. 단일 flag 바이트와 공개키 재료를 함께
          해시해서 얻습니다. 이 flag가 어느 서명 검증기를 쓸지 알려 줍니다.
        </p>

        <AddressDerivation locale="ko" />

        <Callout variant="info" locale="ko">
          주소에 flag가 들어가기 때문에 같은 개인키라도 Ed25519와 Secp256k1로 유도하면
          전혀 다른 주소가 나옵니다. 여러 방식을 지원하는 지갑은 이걸 그대로 보여 줍니다.
          하나의 통합 ID를 공짜로 얻을 수는 없습니다.
        </Callout>

        <h2>3. 멀티시그, 1급 온체인 객체</h2>
        <p>
          이더리움처럼 스마트 컨트랙트로 만드는 게 아니라, Sui에서 멀티시그는 프리미티브입니다.
          가중치를 가진 공개키 리스트와 임계값을 정해서 묶으면, 그 묶음의 해시가 곧 주소입니다.
          임계값을 채울 만큼의 공개키들로 서명된 트랜잭션은 그 자체로 유효합니다.
        </p>

        <CodeBlock
          lang="typescript"
          filename="multisig.ts"
          code={`import { MultiSigPublicKey } from "@mysten/sui/multisig";

const multisig = MultiSigPublicKey.fromPublicKeys({
  threshold: 2,
  publicKeys: [
    { publicKey: alice.getPublicKey(), weight: 1 },
    { publicKey: bob.getPublicKey(),   weight: 1 },
    { publicKey: carol.getPublicKey(), weight: 1 },
  ],
});

const multisigAddress = multisig.toSuiAddress();   // 0x42aa…01dd

const sigA = await alice.signTransaction(txBytes);
const sigB = await bob.signTransaction(txBytes);
const combined = multisig.combinePartialSignatures([sigA.signature, sigB.signature]);`}
        />

        <p>
          검증자가 온체인에서 결합된 서명을 확인합니다. 멀티시그 컨트랙트도, 셋업 트랜잭션도,
          업그레이드 스토리도 없습니다. 정책을 바꾸면 그냥 새 주소가 나올 뿐입니다.
        </p>

        <h2>4. 스폰서 트랜잭션</h2>
        <p>
          Sui 트랜잭션은 의도에 서명하는 sender 하나와, 가스 코인을 제공하고 서명하는
          별도의 sponsor를 가질 수 있습니다. 이 분리가 두 가지 흔한 패턴을 풀어 줍니다.
        </p>
        <ul>
          <li>
            <strong>가스 없는 온보딩.</strong> dApp이 사용자의 첫 몇 개 트랜잭션을 대신
            결제해 줘서, 사용자가 시작하는 데 SUI가 필요 없게 합니다.
          </li>
          <li>
            <strong>컴플라이언스 분리.</strong> 기관이 자기 트레저리 지갑에서 가스를 내고,
            트레이더는 자기 키로만 서명합니다.
          </li>
        </ul>

        <CodeBlock
          lang="typescript"
          filename="sponsor.ts"
          code={`// sender가 트랜잭션 의도를 구성하고 서명
const tx = new Transaction();
tx.setSender(USER);
tx.transferObjects([nft], tx.pure.address(RECIPIENT));
const intentBytes = await tx.build({ client, onlyTransactionKind: true });

// sponsor가 gas payment를 붙이고 서명
const sponsored = await client.dryRunTransactionBlock({ … });
const sponsorSig = await sponsor.signTransaction(sponsored.txBytes);

// 두 서명이 함께 실어 보낸다
const result = await client.executeTransactionBlock({
  transactionBlock: sponsored.txBytes,
  signature: [userSig, sponsorSig],
});`}
        />

        <h2>5. zkLogin, 구글 계정으로 Sui 서명하기</h2>
        <p>
          zkLogin은 Sui가 만든 가장 의미 있는 UX 변화입니다. 사용자가 구글(또는 애플, 트위치,
          페이스북…)에 로그인하면 실제 사용자 보관(self-custodial) Sui 주소가 나옵니다.
          확장 프로그램을 깔 필요도 없습니다. 이게 안전한 이유는 OAuth JWT 위에 얹은
          Groth16 zk-SNARK가 그렇게 만들었기 때문입니다.
        </p>

        <ZkLoginFlow locale="ko" />

        <Callout variant="key" locale="ko">
          zkLogin은 OAuth 공급자를 서명 신뢰 경로에 두지 않습니다. ‘JWT가 공급자 서명을
          받았다’ 그 이상은 아닙니다. 공급자는 Sui 주소를 모릅니다(주소는 로컬에서 솔트와
          함께 유도됩니다). 검증자는 JWT를 모릅니다(증명만 봅니다). 회로 전체 풀이는
          <a href="/zklogin"> zkLogin 챕터</a>에 있습니다.
        </Callout>

        <h2>6. 저장</h2>
        <p>
          지갑이 저장하는 것은 익숙한 것들입니다. mnemonic 또는 raw 개인키, 사용자가 정한
          비밀번호로 암호화. 공식 Sui 지갑은 scrypt와 AES-GCM을 씁니다. 모바일 지갑은
          보통 기기의 시큐어 엔클레이브(iOS Keychain, Android Keystore)에 위임합니다.
        </p>
        <p>
          zkLogin은 비밀이 다릅니다. 사용자의 16바이트 솔트입니다. 잃어버리면 구글 계정만으로는
          주소를 다시 유도할 수 없습니다. 솔트 서비스가 사용자를 위해 보관해 주거나(Mysten
          Labs도 공개 서비스를 운영), 자기 보관도 가능합니다. 대부분 프로덕션 dApp은
          이걸 섞어 씁니다.
        </p>

        <Callout variant="good" locale="ko" title="요약">
          BIP-39 mnemonic, SLIP-10 유도, 32바이트 Ed25519 주소. 또는 시드 문구를 통째로
          건너뛰고 구글로 로그인해서 같은 강도의 자기 보관 zkLogin 주소를 받음. 멀티시그는
          온체인 1급 프리미티브이고, 스폰서 트랜잭션은 누군가 대신 가스를 내게 해 줍니다.
        </Callout>
      </PageShell>
    );
  }

  return (
    <PageShell
      locale="en"
      slug={slug}
      kicker="Chapter 02, Fundamentals"
      title="Wallets, seeds, and zkLogin"
      reading="9 min"
      intro={
        <>
          On Ethereum, a private key is a 256-bit number and the address is the last 20 bytes
          of its keccak hash. On Sui the shape is almost identical, with three exceptions.
          "A private key" can be six different things, the address is 32 bytes, and one of
          those six paths starts with a Google login instead of a seed phrase.
        </>
      }
    >
      <h2>1. From mnemonic to keypair</h2>
      <p>
        The default Sui wallet derives from a BIP-39 mnemonic exactly as Bitcoin and
        Ethereum wallets do. The mnemonic decodes to a 512-bit seed via PBKDF2. The seed
        feeds into SLIP-10 (for Ed25519) or BIP-32 (for Secp256k1 and r1) to produce a
        hierarchical deterministic tree of keys.
      </p>

      <CodeBlock
        lang="typescript"
        filename="derive.ts"
        code={`import { Ed25519Keypair } from "@mysten/sui/keypairs/ed25519";

const MNEMONIC =
  "abandon ability able about above absent absorb abstract …";

// SLIP-10 path for Sui: m/44'/784'/account'/change'/address'
const keypair = Ed25519Keypair.deriveKeypair(
  MNEMONIC,
  "m/44'/784'/0'/0'/0'"  // coin type 784 = SUI
);

console.log(keypair.getPublicKey().toSuiAddress());
// 0x9c7d…f3a2`}
      />

      <p>
        Two pieces of folklore worth knowing. The <Chip mono tone="accent">784</Chip> coin
        type is officially registered with SLIP-44 and is the same number every official
        wallet uses. And Sui's default keying scheme is Ed25519, not the Secp256k1 used by
        most Ethereum wallets. Both are supported, but if you derive with the wrong one you
        get a completely different address.
      </p>

      <h2>2. Six keying schemes, one address shape</h2>
      <p>
        Every Sui address is exactly 32 bytes and is computed by hashing a single-byte flag
        with the public-key material. The flag tells validators which signature verifier
        to use.
      </p>

      <AddressDerivation locale="en" />

      <Callout variant="info" locale="en">
        Because addresses include the flag, the same private key under Ed25519 and
        Secp256k1 produces two completely different addresses. Wallets that offer multiple
        schemes will show this. You do not get a unified identity for free.
      </Callout>

      <h2>3. Multisig, a first-class on-chain primitive</h2>
      <p>
        Instead of being a smart contract (as on Ethereum), multisig on Sui is a primitive.
        You assemble a list of pubkeys with weights and a threshold. The hash of that list
        <em> is</em> an address. Any transaction signed by enough pubkeys to clear the
        threshold is valid.
      </p>

      <CodeBlock
        lang="typescript"
        filename="multisig.ts"
        code={`import { MultiSigPublicKey } from "@mysten/sui/multisig";

const multisig = MultiSigPublicKey.fromPublicKeys({
  threshold: 2,
  publicKeys: [
    { publicKey: alice.getPublicKey(), weight: 1 },
    { publicKey: bob.getPublicKey(),   weight: 1 },
    { publicKey: carol.getPublicKey(), weight: 1 },
  ],
});

const multisigAddress = multisig.toSuiAddress();   // 0x42aa…01dd

const sigA = await alice.signTransaction(txBytes);
const sigB = await bob.signTransaction(txBytes);
const combined = multisig.combinePartialSignatures([sigA.signature, sigB.signature]);`}
      />

      <p>
        Validators verify the combined signature on chain. No multisig contract, no setup
        transaction, no upgrade story. Change the policy and you get a new address.
      </p>

      <h2>4. Sponsored transactions</h2>
      <p>
        A Sui transaction can have one sender (who signs the intent) and a different sponsor
        (who provides and signs the gas coin). This unblocks two common patterns.
      </p>
      <ul>
        <li>
          <strong>Gasless onboarding.</strong> A dApp sponsors the user's first few
          transactions so they do not need SUI to begin.
        </li>
        <li>
          <strong>Compliance separation.</strong> An institution pays gas from a treasury
          wallet while traders sign with their own keys.
        </li>
      </ul>

      <CodeBlock
        lang="typescript"
        filename="sponsor.ts"
        code={`// sender builds and signs the transaction intent
const tx = new Transaction();
tx.setSender(USER);
tx.transferObjects([nft], tx.pure.address(RECIPIENT));
const intentBytes = await tx.build({ client, onlyTransactionKind: true });

// sponsor adds a gas payment and signs it
const sponsored = await client.dryRunTransactionBlock({ … });
const sponsorSig = await sponsor.signTransaction(sponsored.txBytes);

// both signatures travel together
const result = await client.executeTransactionBlock({
  transactionBlock: sponsored.txBytes,
  signature: [userSig, sponsorSig],
});`}
      />

      <h2>5. zkLogin, sign a Sui tx with your Google account</h2>
      <p>
        zkLogin is Sui's most consequential UX move. A user signs in to Google (or Apple,
        Twitch, Facebook) and ends up with a real, self-custodied Sui address. There is no
        extension to install. The cryptography that makes this safe is a Groth16 zk-SNARK
        over the OAuth JWT.
      </p>

      <ZkLoginFlow locale="en" />

      <Callout variant="key" locale="en">
        zkLogin does not put the OAuth provider in the trust path of a signature beyond
        "the JWT is signed". The provider never sees the Sui address (it is derived locally
        with a salt) and validators never see the JWT (they only see the proof). The full
        breakdown of the circuit is in the <a href="/en/zklogin">zkLogin chapter</a>.
      </Callout>

      <h2>6. Storage at rest</h2>
      <p>
        Wallets store the same kinds of secrets we are used to. A mnemonic or raw private
        key, encrypted under a user-chosen password. The official Sui Wallet uses scrypt
        plus AES-GCM. Mobile wallets typically delegate to the device's secure enclave (iOS
        Keychain, Android Keystore).
      </p>
      <p>
        For zkLogin, the secret is different. It is the user's 16-byte salt. Lose it and
        you can no longer derive your address from your Google account. Salt services exist
        that custody this for the user (Mysten Labs runs one publicly), or you can
        self-custody. Most production dApps use a mix.
      </p>

      <Callout variant="good" locale="en" title="Recap">
        BIP-39 mnemonic, SLIP-10 derivation, 32-byte Ed25519 address. Or skip the seed
        phrase entirely. Sign in with Google and receive a zkLogin address that is just as
        cryptographically sound. Multisig is a first-class on-chain primitive, and
        sponsored transactions let someone else pay your gas.
      </Callout>
    </PageShell>
  );
}
