import { PageShell } from "@/components/page-shell";
import { CodeBlock } from "@/components/code-block";
import { Callout } from "@/components/callout";
import { Chip } from "@/components/chip";
import type { Locale } from "@/i18n/locale";

const slug = "/deploy-move-package";

export function DeployMoveArticle({ locale }: { locale: Locale }) {
  if (locale === "ko") {
    return (
      <PageShell
        locale="ko"
        slug={slug}
        kicker="04화, Move"
        title="Move 패키지를 배포한다는 것"
        reading="11분"
        intro={
          <>
            Sui에서 컨트랙트를 배포한다는 건, 하나의 트랜잭션으로 하나의 컨트랙트를 만든다는
            뜻이 아닙니다. 하나의 트랜잭션이 하나의 <em>불변 패키지 객체</em>와, 새
            <Chip mono>UpgradeCap</Chip> 하나, 그리고 부수효과들(init 함수, OTW)을 만들어
            냅니다. 이 챕터는 배포 흐름과, 그 흐름 위에 얹히는 업그레이드 이야기를
            한 바퀴 돕니다.
          </>
        }
      >
        <h2>1. 프로젝트의 모양</h2>
        <p>
          Sui Move 패키지는 루트에 <code>Move.toml</code>이 있고{" "}
          <code>sources/</code> 폴더 안에 <code>.move</code> 파일들이 있는 디렉터리입니다.
          <code> sui move new</code>가 만들어 주는 기본 트리는 이렇습니다.
        </p>

        <CodeBlock
          lang="bash"
          filename="layout"
          code={`my_package/
├── Move.toml          # 이름, edition, deps
├── sources/
│   └── my_module.move # 모듈 하나 이상
├── tests/             # Move로 쓰는 단위 테스트
│   └── my_module_tests.move
└── Move.lock          # 해결된 dep 버전, 자동 생성`}
        />

        <CodeBlock
          lang="toml"
          filename="Move.toml"
          code={`[package]
name      = "my_package"
edition   = "2024.beta"
license   = "Apache-2.0"
authors   = ["alice <a@x.io>"]

[dependencies]
Sui = { git = "https://github.com/MystenLabs/sui.git", subdir = "crates/sui-framework/packages/sui-framework", rev = "framework/mainnet" }

[addresses]
my_package = "0x0"   # 배포 시점에 채워진다`}
        />

        <p>
          패키지 주소 자리에 <Chip mono>0x0</Chip>이 들어 있는 건 의도된 것입니다. 배포
          전까지 모듈은 자기 주소를 모릅니다. Sui가 온체인에서 부여하니까요.
          <code> sui move build</code>가 만들어 내는 바이트코드 안에 컴파일러가 진짜 주소를
          꿰매 넣어 줍니다.
        </p>

        <h2>2. init 함수</h2>
        <p>
          각 모듈은 정확히 하나의 <code>init</code> 함수를 선언할 수 있습니다. 이 함수는
          정확히 한 번, 배포 시점에 런타임이 sender를 publisher로 두고 직접 호출합니다.
          publisher capability를 발급하거나, treasury를 만들거나, config 객체를 freeze
          하거나, OTW를 claim하기에 가장 알맞은 자리입니다.
        </p>

        <CodeBlock
          lang="move"
          filename="sources/coin.move"
          code={`module my_package::brew {
    use sui::coin::{Self, TreasuryCap};
    use sui::tx_context::TxContext;
    use sui::transfer;

    // one-time witness, 반드시 모듈 이름과 대문자가 일치해야 함
    public struct BREW has drop {}

    fun init(witness: BREW, ctx: &mut TxContext) {
        // OTW 클레임, TreasuryCap 발급 후 publisher에게 전송
        let (treasury, metadata) = coin::create_currency(
            witness, 9, b"BREW", b"Brew Token",
            b"Demo token", option::none(), ctx,
        );
        transfer::public_freeze_object(metadata);
        transfer::public_transfer(treasury, ctx.sender());
    }
}`}
        />

        <Callout variant="key" locale="ko">
          One-Time Witness(OTW)는 <code>drop</code>만 가지고 필드가 없는, 모듈명과 같은
          대문자 이름의 타입입니다. 런타임이 배포할 때 딱 한 번 인스턴스를 만들어 주고,
          나중에 다시 만들 길이 없습니다. ‘이 모듈이 이 함수를 정확히 한 번만 부르게 한다’는
          제약을 Sui가 강제하는 방식입니다.
        </Callout>

        <h2>3. 로컬 빌드</h2>
        <p>
          <code>sui move build</code>는 패키지를 Move 바이트코드 모듈 집합과 의존 패키지
          ID 매니페스트로 컴파일합니다. 컴파일러는 타입 체커, 바이트코드 검증기(Move의
          선형 타입 규율을 강제하는), 그리고 <code>Move.toml</code>에 박힌 Sui 프레임워크
          버전에 대한 의존 해석을 같이 돌립니다.
        </p>

        <CodeBlock
          lang="bash"
          filename="terminal"
          code={`$ sui move build
INCLUDING DEPENDENCY Sui
INCLUDING DEPENDENCY MoveStdlib
BUILDING my_package

# build/my_package/bytecode_modules/*.mv 와
# build/my_package/package_metadata.json 이 만들어진다`}
        />

        <h2>4. 배포할 때 실제로 체인에 올라가는 것</h2>
        <p>
          배포는 PTB 명령 한 개, <code>Publish</code>입니다. 인수는 두 개입니다. 컴파일된
          모듈들과 의존 패키지 ID 리스트. 이 한 번이 세 가지 온체인 객체를 만들어 냅니다.
        </p>

        <ul>
          <li>
            <strong>패키지 객체</strong>. 불변, 이후 다시는 변경되지 않습니다. 이 객체의
            주소가 곧 모든 사람이 가리키는 ‘컨트랙트 주소’입니다.
          </li>
          <li>
            <strong><Chip mono>UpgradeCap</Chip></strong>. publisher가 소유합니다.
            이게 없으면 누구도 다시 새 버전을 올릴 수 없습니다.
          </li>
          <li>
            <strong><code>init</code>가 만든 것들</strong>. treasury cap, admin cap,
            공유 config 객체, freeze된 메타데이터 등.
          </li>
        </ul>

        <CodeBlock
          lang="bash"
          filename="terminal"
          code={`$ sui client publish --gas-budget 200_000_000

──────────────────────── Transaction Effects ────────────────────────
Status: Success
Created:
  - 0x9c…11   Immutable    Package my_package
  - 0x42…aa   0xa11ce      UpgradeCap
  - 0xfa…fc   0xa11ce      TreasuryCap<my_package::brew::BREW>
  - 0xee…0f   Immutable    CoinMetadata<…BREW>

Published package: 0x9c7d…11`}
        />

        <h2>5. 업그레이드 정책</h2>
        <p>
          Sui 패키지는 ‘패치’되지 않습니다. 새로 만든 다른 주소의 불변 패키지로 다시 배포되는
          방식입니다. 배포 때 받은 <code>UpgradeCap</code>이 재배포 가능 여부와, 새 버전이
          얼마나 제한되어야 하는지를 정합니다. cap에는 세 가지가 들어 있습니다.
        </p>

        <CodeBlock
          lang="move"
          filename="from sui::package"
          code={`public struct UpgradeCap has key, store {
    id: UID,
    package: ID,            // 이 cap이 통제하는 불변 패키지
    version: u64,           // 현재 버전, 단조 증가
    policy: u8,             // COMPATIBLE / ADDITIVE / DEP_ONLY 중 하나
}`}
        />

        <div className="not-prose grid grid-cols-1 sm:grid-cols-3 gap-3 my-6">
          <Policy
            name="Compatible"
            chip="0"
            desc="기본값. 새 버전은 모듈과 함수를 추가할 수 있습니다. 기존 public 함수의 시그니처는 그대로여야 하고, 스토리지 레이아웃은 하위 호환이어야 합니다."
          />
          <Policy
            name="Additive"
            chip="128"
            desc="더 엄격. 새 모듈과 새 entry point만 더할 수 있습니다. 기존 모듈은 바이트 단위로 고정됩니다."
          />
          <Policy
            name="Dep-only"
            chip="192"
            desc="가장 엄격. 의존 목록만 바꿀 수 있습니다. 코드 편집은 금지."
          />
        </div>

        <p>
          publisher는 언제든 정책을 <em>더 엄격하게</em> 만들 수 있고, cap을 파괴해서
          패키지를 영구적으로 동결할 수 있습니다. 완화는 구조적으로 금지되어 있습니다.
          그걸 가능하게 하는 Move 호출 자체가 없습니다.
        </p>

        <Callout variant="warn" locale="ko">
          배포된 패키지의 코드는 이름이 아니라 ID로 참조됩니다. 업그레이드 이후에도 호출자는
          예전 버전의 ID에 고정해서 예전 동작을 그대로 쓸 수 있습니다. Move 런타임은
          PTB가 지정하는 버전으로 <code>my_package</code>를 해석합니다. 프로토콜 차원의
          ‘latest’ 별칭은 없습니다.
        </Callout>

        <h2>6. 업그레이드 트랜잭션</h2>
        <p>
          업그레이드는 세 명령을 <Chip mono>UpgradeCap</Chip>으로 묶은 PTB입니다. authorize,
          publish, commit.
        </p>

        <CodeBlock
          lang="typescript"
          filename="upgrade.ts"
          code={`const tx = new Transaction();

const ticket = tx.moveCall({
  target: "0x2::package::authorize_upgrade",
  arguments: [tx.object(UPGRADE_CAP), tx.pure.u8(0 /* compatible */), tx.pure(digest)],
});

const receipt = tx.upgrade({
  modules,
  dependencies,
  package: CURRENT_PACKAGE_ID,
  ticket,
});

tx.moveCall({
  target: "0x2::package::commit_upgrade",
  arguments: [tx.object(UPGRADE_CAP), receipt],
});`}
        />

        <p>
          receipt는 핫포테이토(드롭도 저장도 불가능한 구조체)라서 commit 단계는 반드시
          같은 PTB 안에 있어야 합니다. 업그레이드를 publish 하고 commit을 깜빡하는 일이
          타입 차원에서 막힙니다.
        </p>

        <h2>7. 검증</h2>
        <p>
          Sui 클라이언트(CLI, 익스플로러, SDK)는 패키지 ID로 온체인 바이트코드를 가져와
          로컬 빌드와 바이트 단위로 비교할 수 있습니다. 공식{" "}
          <code>sui client verify-source</code>가 배포된 것과 저장소가 주장하는 것이
          같은지 확인해 줍니다. Sui식의 ‘Etherscan verified’이지만, 진실의 출처가 중앙
          서비스가 아니라 체인 자체입니다.
        </p>

        <Callout variant="good" locale="ko" title="요약">
          배포는 불변 패키지 하나, UpgradeCap 하나, init이 만든 것들을 만들어 냅니다.
          업그레이드는 cap이 통제하는 새 불변 패키지이고, 정책은 더 엄격해질 수만 있습니다.
          제자리 패치는 없습니다. 모든 버전은 자기 ID를 갖습니다.
        </Callout>
      </PageShell>
    );
  }

  return (
    <PageShell
      locale="en"
      slug={slug}
      kicker="Chapter 04, Move"
      title="Publishing a Move package"
      reading="11 min"
      intro={
        <>
          Deploying a contract on Sui is not a single transaction that produces a single
          contract. It is a single transaction that produces an <em>immutable package
          object</em>, a fresh <Chip mono>UpgradeCap</Chip>, and zero or more side effects
          (init functions, one-time witnesses). This chapter walks the publish flow and
          the upgrade story that hangs off it.
        </>
      }
    >
      <h2>1. Project shape</h2>
      <p>
        A Sui Move package is a directory with a <code>Move.toml</code> at the root and a
        <code> sources/</code> folder of <code>.move</code> files. The default tree from
        <code> sui move new</code>:
      </p>

      <CodeBlock
        lang="bash"
        filename="layout"
        code={`my_package/
├── Move.toml          # name, edition, deps
├── sources/
│   └── my_module.move # one or more modules
├── tests/             # unit tests, also Move files
│   └── my_module_tests.move
└── Move.lock          # resolved dep versions, auto-generated`}
      />

      <CodeBlock
        lang="toml"
        filename="Move.toml"
        code={`[package]
name      = "my_package"
edition   = "2024.beta"
license   = "Apache-2.0"
authors   = ["alice <a@x.io>"]

[dependencies]
Sui = { git = "https://github.com/MystenLabs/sui.git", subdir = "crates/sui-framework/packages/sui-framework", rev = "framework/mainnet" }

[addresses]
my_package = "0x0"   # filled in at publish time`}
      />

      <p>
        The placeholder <Chip mono>0x0</Chip> for the package address is deliberate. Until
        publish, the module does not know its own address. Sui assigns it on chain. The
        compiler stitches in the real address as part of <code>sui move build</code>'s
        output bytecode.
      </p>

      <h2>2. The init function</h2>
      <p>
        Each module may declare exactly one <code>init</code> function. It runs exactly
        once, at publish, by the runtime, with the publisher as sender. It is the
        canonical place to mint a publisher capability, create a treasury, freeze a config
        object, or claim a one-time witness.
      </p>

      <CodeBlock
        lang="move"
        filename="sources/coin.move"
        code={`module my_package::brew {
    use sui::coin::{Self, TreasuryCap};
    use sui::tx_context::TxContext;
    use sui::transfer;

    // one-time witness, must match the module name in CAPS
    public struct BREW has drop {}

    fun init(witness: BREW, ctx: &mut TxContext) {
        // claim the OTW, mint a TreasuryCap, send to publisher
        let (treasury, metadata) = coin::create_currency(
            witness, 9, b"BREW", b"Brew Token",
            b"Demo token", option::none(), ctx,
        );
        transfer::public_freeze_object(metadata);
        transfer::public_transfer(treasury, ctx.sender());
    }
}`}
      />

      <Callout variant="key" locale="en">
        A one-time witness (OTW) is a type with the <code>drop</code> ability and no
        fields, named in CAPS to match its module. The runtime constructs exactly one
        instance of it during publish. You cannot get a second one later. It is how Sui
        enforces "this module gets to call this function exactly once."
      </Callout>

      <h2>3. Building locally</h2>
      <p>
        <code>sui move build</code> compiles the package to a set of Move bytecode modules
        and a manifest of dependency package IDs. The compiler runs the type checker, the
        bytecode verifier (which enforces Move's linear type discipline), and dependency
        resolution against the Sui framework version pinned in <code>Move.toml</code>.
      </p>

      <CodeBlock
        lang="bash"
        filename="terminal"
        code={`$ sui move build
INCLUDING DEPENDENCY Sui
INCLUDING DEPENDENCY MoveStdlib
BUILDING my_package

# emits build/my_package/bytecode_modules/*.mv
# and build/my_package/package_metadata.json`}
      />

      <h2>4. Publishing, what actually goes on chain</h2>
      <p>
        The publish flow is a single PTB command, <code>Publish</code>, with two arguments:
        the compiled modules and the list of dependency package IDs. It produces three
        on-chain objects.
      </p>

      <ul>
        <li>
          <strong>The package object</strong>, immutable, never mutated again. Its address
          is the "contract address" everyone references.
        </li>
        <li>
          <strong>An <Chip mono>UpgradeCap</Chip></strong>, owned by the publisher. Without
          it, no one can ever publish a new version.
        </li>
        <li>
          <strong>Whatever <code>init</code> produced</strong>, treasury caps, admin caps,
          shared config objects, frozen metadata.
        </li>
      </ul>

      <CodeBlock
        lang="bash"
        filename="terminal"
        code={`$ sui client publish --gas-budget 200_000_000

──────────────────────── Transaction Effects ────────────────────────
Status: Success
Created:
  - 0x9c…11   Immutable    Package my_package
  - 0x42…aa   0xa11ce      UpgradeCap
  - 0xfa…fc   0xa11ce      TreasuryCap<my_package::brew::BREW>
  - 0xee…0f   Immutable    CoinMetadata<…BREW>

Published package: 0x9c7d…11`}
      />

      <h2>5. Upgrade policies</h2>
      <p>
        Sui packages are not patched. They are re-published as a new immutable package
        with a fresh address. The <code>UpgradeCap</code> you got at publish time decides
        whether a re-publish is allowed and how restrictive the new version must be. The
        cap stores three things.
      </p>

      <CodeBlock
        lang="move"
        filename="from sui::package"
        code={`public struct UpgradeCap has key, store {
    id: UID,
    package: ID,            // the immutable package this controls
    version: u64,           // current version, monotonically increasing
    policy: u8,             // one of COMPATIBLE / ADDITIVE / DEP_ONLY
}`}
      />

      <div className="not-prose grid grid-cols-1 sm:grid-cols-3 gap-3 my-6">
        <Policy
          name="Compatible"
          chip="0"
          desc="The default. New version may add modules and functions. Existing public functions must keep the same signature. Storage layout must be backward-compatible."
        />
        <Policy
          name="Additive"
          chip="128"
          desc="Stricter. Can only add new modules and new entry points. Existing modules are frozen byte-for-byte."
        />
        <Policy
          name="Dep-only"
          chip="192"
          desc="Strictest. Can only change which packages are listed as dependencies. No code edits allowed."
        />
      </div>

      <p>
        The publisher can <em>tighten</em> the policy at any time and <em>destroy</em> the
        cap to make the package permanently frozen. Loosening is forbidden by construction.
        There is no Move call to do it.
      </p>

      <Callout variant="warn" locale="en">
        A published package's code is referenced by ID, not name. After an upgrade,
        callers can still pin to the old version's ID and keep the old behavior. The Move
        runtime resolves <code>my_package</code> in the PTB to the version the wallet
        specifies. There is no protocol-level "latest" alias.
      </Callout>

      <h2>6. The upgrade transaction</h2>
      <p>
        Upgrading is a PTB with three commands chained by the <Chip mono>UpgradeCap</Chip>:
        authorize, publish, and commit.
      </p>

      <CodeBlock
        lang="typescript"
        filename="upgrade.ts"
        code={`const tx = new Transaction();

const ticket = tx.moveCall({
  target: "0x2::package::authorize_upgrade",
  arguments: [tx.object(UPGRADE_CAP), tx.pure.u8(0 /* compatible */), tx.pure(digest)],
});

const receipt = tx.upgrade({
  modules,
  dependencies,
  package: CURRENT_PACKAGE_ID,
  ticket,
});

tx.moveCall({
  target: "0x2::package::commit_upgrade",
  arguments: [tx.object(UPGRADE_CAP), receipt],
});`}
      />

      <p>
        The receipt is a hot-potato value (a struct without <code>drop</code> or
        <code> store</code>), so the commit step must be in the same PTB. You cannot
        publish an upgrade and forget to commit it.
      </p>

      <h2>7. Verification</h2>
      <p>
        Sui clients (CLI, explorers, SDKs) can fetch the on-chain bytecode by package ID
        and compare it byte-for-byte with a local build. The official
        <code> sui client verify-source</code> command checks that what was deployed
        matches what the repository claims. This is the Sui-native "Etherscan verified"
        story, but the source of truth is the chain, not a centralized service.
      </p>

      <Callout variant="good" locale="en" title="Recap">
        Publish writes an immutable package, a single UpgradeCap, and whatever init
        produced. Upgrades are new immutable packages controlled by the cap and bounded by
        a policy that can only tighten. There is no in-place patch. Every version has its
        own ID.
      </Callout>
    </PageShell>
  );
}

function Policy({
  name,
  chip,
  desc,
}: {
  name: string;
  chip: string;
  desc: string;
}) {
  return (
    <div className="rounded-xl border border-line bg-surface-soft p-4">
      <div className="flex items-baseline justify-between mb-2">
        <div className="text-ink font-semibold">{name}</div>
        <Chip tone="accent">{chip}</Chip>
      </div>
      <p className="text-sm text-muted leading-relaxed">{desc}</p>
    </div>
  );
}
