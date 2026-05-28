import { PageShell } from "@/components/page-shell";
import { CodeBlock } from "@/components/code-block";
import { Callout } from "@/components/callout";
import { Chip } from "@/components/chip";
import { WalrusEncoding } from "@/components/diagram/walrus-encoding";
import type { Locale } from "@/i18n/locale";

const slug = "/walrus";

export function WalrusArticle({ locale }: { locale: Locale }) {
  if (locale === "ko") {
    return (
      <PageShell
        locale="ko"
        slug={slug}
        kicker="11화, 프로토콜"
        title="Walrus, Sui에 정산되는 분산 스토리지"
        reading="11분"
        intro={
          <>
            Walrus는 Mysten Labs가 Sui와 함께 만드는 스토리지 프로토콜입니다. 이미지, JSON,
            ML 가중치, 아카이브 같은 blob을 중앙형 오브젝트 스토리지에 견줄 만한 가격에
            저장하면서도, 가용성을 온체인에서 증명 가능하게 만들어 줍니다. 흥미로운
            엔지니어링은 Red Stuff라는 소거 부호 방식과, 회계를 Sui로 정산하는 방식에
            있습니다.
          </>
        }
      >
        <WalrusEncoding locale="ko" />

        <h2>1. Walrus가 푸는 문제</h2>
        <p>
          5 MB짜리 이미지를 Sui에 통째로 올리는 건 기술적으로는 되지만 말이 안 됩니다.
          스토리지 비용이 바이트당 76 MIST니까, 5 MB만 써도 약 0.38 SUI가 들어요. IPFS에
          올리면 비용은 해결되지만, Sui 검증자가 보장해 주는 가용성은 잃습니다. Walrus는
          그 중간을 갑니다. 독립적인 스토리지 노드 집합에 데이터를 분산 저장하고, 그
          가용성 계약을 Sui 위에 검증 가능하게 기록합니다.
        </p>

        <h2>2. Red Stuff 소거 부호</h2>
        <p>
          blob을 N개의 스토리지 노드에 단순히 통째로 저장하는 건 N배 비싸고, 무임승차도
          유도합니다. 교과서적 해법은 소거 부호입니다. blob을 k개의 데이터 조각으로
          쪼개고, N − k개의 패리티 조각을 만들면, 어느 k개로도 원본 복원이 가능합니다.
          Reed-Solomon이 표준이고요.
        </p>

        <p>Red Stuff는 <em>2차원</em> 소거 부호입니다.</p>

        <ul>
          <li>blob을 source symbol의 행렬로 자릅니다.</li>
          <li>각 <strong>행</strong>을 primary 부호로, 각 <strong>열</strong>을 secondary 부호로 인코딩합니다.</li>
          <li>각 스토리지 노드는 행 하나와 열 하나를 받습니다. ‘primary sliver’와 ‘secondary sliver’.</li>
        </ul>

        <p>
          복구는 양방향으로 가능합니다. primary sliver f + 1개면 그 행 인코딩을 그대로
          복구합니다. secondary sliver 2f + 1개면 충분한 수의 열을 복구해서, 다시 행을
          복원합니다. 이 이중 인코딩이 f까지의 비잔틴 스토리지 노드에 견디게 해 주고,
          수리(repair)도 효율적입니다. 노드 하나가 죽었을 때 그 행만 가지고 대체 노드를
          채울 수 있습니다. 블롭 전체를 다시 들어 올릴 필요가 없습니다.
        </p>

        <Callout variant="key" locale="ko">
          Red Stuff의 스토리지 오버헤드는 약 5배입니다(노드 전체에 걸쳐). 통째 복제(약
          100배)에 비해 큰 절약이고, 단일 Reed-Solomon(약 3배)보다는 약간 무겁지만, 그
          대가로 훨씬 빠른 수리를 얻습니다.
        </Callout>

        <h2>3. 인코딩 파라미터, 실제 숫자</h2>
        <p>
          Red Stuff의 추상 설명만으로는 무겁기를 잘 모릅니다. 실제 메인넷에서 쓰는 숫자를
          보면 trade-off가 또렷합니다.
        </p>

        <CodeBlock
          lang="text"
          filename="redstuff-params.txt"
          code={`Walrus 메인넷 (2026·05 기준):
─────────────────────────────────
storage 노드 수 (committee)    n = 100        // 합의 가능
Byzantine 허용                f = 33         // n = 3f + 1
primary sliver 임계          f + 1 = 34
secondary sliver 임계        2f + 1 = 67

블롭 분할 (12 MB 예시):
  source symbols   = 1024
  primary code     = (1024, 341) Reed-Solomon  // 3× expansion
  secondary code   = (1024, 683) Reed-Solomon  // 1.5× expansion
  total storage    = 12 MB × ~5.0 expansion
                   ≈ 60 MB across 100 nodes
                   ≈ 600 kB per node`}
        />

        <p>
          위 ‘5배 expansion’이 Red Stuff의 정체. primary 부호가 3배(노드의 ⅓이 죽어도
          복원), secondary 부호가 1.5배(2f+1 합의 임계 통과). 둘이 곱해져 약 5× 오버헤드.
          단일 Reed-Solomon이 3×로 끝낼 일을 굳이 5×로 늘린 이유는 다음 섹션에서.
        </p>

        <h2>4. 단일 노드 수리 (single-node repair)</h2>
        <p>
          노드 한 대가 죽거나 교체될 때, 그 노드의 sliver를 ‘처음부터 다시 만들기’ 위해
          전체 blob을 다시 다운받는다면? 60 MB 블롭 한 개당 60 MB 전송. 100개 노드가
          균등하게 교체된다고 가정하면 한 epoch에 60 MB × 100 = 6 GB의 수리 트래픽.
          Walrus 규모에서 감당 불가.
        </p>

        <p>
          Red Stuff가 2차원인 이유가 여기 있습니다. 죽은 노드의 sliver를 복원할 때 그 행과
          열만 있으면 됩니다. 60 MB 중 약 1.2 MB(자기 행 + 자기 열)만 받으면 끝.
        </p>

        <CodeBlock
          lang="text"
          filename="repair.txt"
          code={`노드 i가 죽음 → 새 노드 i′로 교체

i가 가지고 있던 것:
  primary_sliver[i]   = 행 i의 1차 부호 조각
  secondary_sliver[i] = 열 i의 2차 부호 조각

i′가 받아야 하는 것:
  1. 행 i의 다른 (k-1)개 primary 조각 → 행 i를 복원
  2. 열 i의 다른 (k-1)개 secondary 조각 → 열 i를 복원

전송량: 2 × (k-1) × symbol_size  ≈  단일 블롭 크기의 1/n
        // 100 노드 시 60 MB → 약 1.2 MB`}
        />

        <Callout variant="key" locale="ko">
          이 ‘O(blob/n) 수리’가 Red Stuff의 진짜 가치. 5× 저장 오버헤드를 받아들이는
          대신 노드 교체 비용이 1/n으로 떨어집니다. 노드 교체가 잦은 대규모 스토리지
          네트워크에서는 이게 단일 Reed-Solomon의 3× 보다 훨씬 경제적.
        </Callout>

        <h2>5. 등장 인물</h2>

        <div className="not-prose grid grid-cols-1 md:grid-cols-3 gap-3 my-6">
          <Actor
            name="스토리지 노드"
            desc="sliver를 들고 있는 독립 운영자. SUI를 본드로 스테이킹, 읽기/쓰기를 서빙, committee 인증서에 참여."
          />
          <Actor
            name="클라이언트(사용자, dApp)"
            desc="blob을 로컬에서 인코딩, 노드에 sliver를 배포, 서명된 영수증을 모음."
          />
          <Actor
            name="Sui 시스템 컨트랙트"
            desc="누가 무엇을 얼마나 보관 중인지 추적, 결제 정산, 챌린지 실패한 노드 슬래시."
          />
        </div>

        <h2>6. blob 쓰기</h2>
        <ol>
          <li>클라이언트가 Red Stuff로 blob을 sliver로 인코딩합니다. 블롭 ID는 모든 sliver에 대한 머클 해시입니다.</li>
          <li>각 sliver를 그 노드 공개키에 대응시켜 업로드합니다.</li>
          <li>노드들이 서명된 ack를 돌려줍니다.</li>
          <li>
            ack 2f + 1개를 모은 클라이언트가 Sui에 <Chip mono>RegisterBlob</Chip> 트랜잭션을
            보냅니다. blob ID, 크기, 만료 에폭, 그리고 그 서명 묶음을 함께 담아서요.
          </li>
          <li>
            Sui 컨트랙트가 서명 집합을 검증하고, 요청한 스토리지 결제를 잠그고,{" "}
            <Chip mono>BlobRegistered</Chip> 이벤트를 발행합니다.
          </li>
        </ol>

        <CodeBlock
          lang="typescript"
          filename="store.ts"
          code={`import { WalrusClient } from "@mysten/walrus";

const walrus = new WalrusClient({ suiClient, packageId: WALRUS_PACKAGE });

const { blobId, certificate } = await walrus.encodeAndStore(blobBytes, {
  epochs: 30,                  // 약 30일 보관
  deletable: true,             // 만료 전 unstore 가능
});

// certificate가 등록 트랜잭션과 함께 Sui로 전송된다
console.log("Stored", blobId);   // sliver의 base64 해시`}
        />

        <h2>7. blob 읽기</h2>
        <p>
          읽기는 합의가 필요 없습니다. 누구나 어느 노드에서든 sliver를 가져와서 복원할 수
          있습니다. 클라이언트는 primary sliver를 먼저 요청합니다(필요 개수가 적으니까).
          응답이 충분치 않으면 더 넓은 정족수의 secondary sliver로 폴백합니다. 유효한
          복원은 증명 가능합니다. 복원된 sliver의 머클 루트가 온체인 blob ID와 같아야
          합니다.
        </p>

        <h2>8. 챌린지 프로토콜</h2>
        <p>
          Walrus는 상시 챌린지를 돌립니다. 매 에폭마다 (blob, 노드) 쌍의 임의 부분 집합을
          뽑고, 뽑힌 노드는 해당 sliver를 여전히 들고 있다는 새로 서명된 증명을 내놓아야
          합니다. 못 내놓으면 본드가 비율만큼 슬래시됩니다.
        </p>

        <p>
          증명은 간결합니다. sliver 해시에서 blob ID로 가는 머클 경로, 그리고 챌린지
          nonce에 대한 새 서명입니다. 챌린지 nonce는 최근 Sui 체크포인트 해시에서 유도되니
          노드가 미리 만들어 둘 수 없습니다.
        </p>

        <Callout variant="info" locale="ko">
          Walrus의 스토리지 증명이 저렴한 이유는 Sui의 randomness beacon(<code>0x8</code>의
          공유 객체)을 챌린지 소스로 재사용하기 때문입니다. 별도 VRF나 무작위성 가젯이
          필요 없습니다.
        </Callout>

        <h2>9. 가격</h2>
        <p>
          Walrus는 바이트당 에폭당으로 과금합니다. 에폭은 Sui의 24시간 에폭과 정렬돼
          있습니다. 결제는 SUI(또는 스왑 경로를 거친 승인 스테이블코인)로 표시되고, blob이
          만료될 때까지 에스크로에 잠겨 있습니다. 노드가 슬래시되면, 그 스테이크가 영향을
          받은 사용자에게 환급됩니다.
        </p>

        <p>
          2026년 5월 기준 메인넷에서 1 GB를 30일 보관하는 데 약 0.3 SUI가 듭니다. 대략
          $0.30 정도. 읽기 대역폭은 프로토콜 차원에서 무료입니다(스토리지 노드가 자율적으로
          rate-limit 할 수는 있음). 읽기는 Sui를 거치지 않으니까요.
        </p>

        <h2>10. Sui 통합</h2>
        <p>
          Move에서 blob은 Walrus blob ID를 참조하는 온체인 객체입니다. dApp은 그것을 다른
          객체와 동일하게 다룹니다. 소유, 공유, 전송, 동적 필드 부착 모두 가능합니다.
        </p>

        <CodeBlock
          lang="move"
          filename="개념도"
          code={`use sui::object::UID;

public struct Document has key, store {
    id: UID,
    title: String,
    blob_id: vector<u8>,    // 32바이트 Walrus blob 해시
    size_bytes: u64,
    storage_epoch_end: u64, // 스토리지 임대 만료 시점
}

public fun get_content_url(d: &Document): vector<u8> {
    // 오프체인 코드가 blob_id를 https://blob.walrus.site/<id>로 변환
    d.blob_id
}`}
        />

        <p>
          프런트엔드는 <Chip mono>blob_id</Chip>를 읽고, 공용 Walrus 게이트웨이에서 바이트를
          요청해 렌더링합니다. blob이 존재하고 저장 중이라는 사실은 체인이 증명하고,
          게이트웨이는 편의 경로일 뿐입니다.
        </p>

        <Callout variant="good" locale="ko" title="요약">
          Walrus는 스토리지 노드 위에 Red Stuff 2D 소거 부호로 blob을 저장합니다.
          오버헤드 약 5배, f까지의 비잔틴 노드 견딤, 저렴한 수리, Sui randomness beacon을
          이용한 상시 온체인 챌린지. 결제는 Sui에서 정산, 읽기는 스토리지 노드에서 직접,
          dApp은 32바이트 blob ID 필드를 가진 평범한 Sui 객체로 blob을 봅니다.
        </Callout>
      </PageShell>
    );
  }

  return (
    <PageShell
      locale="en"
      slug={slug}
      kicker="Chapter 11, Protocol"
      title="Walrus, decentralized storage backed by Sui"
      reading="11 min"
      intro={
        <>
          Walrus is the storage protocol Mysten Labs ships alongside Sui. It lets dApps
          store blobs (images, JSON, ML weights, archives) at a cost competitive with
          centralized object storage, while keeping availability provable on chain. The
          interesting engineering is in its erasure coding scheme, <em>Red Stuff</em>,
          and in how it settles its accounting back to Sui.
        </>
      }
    >
      <WalrusEncoding locale="en" />

      <h2>1. What problem Walrus is solving</h2>
      <p>
        Putting a 5 MB image on Sui directly is technically possible but absurd. Storage
        cost is 76 MIST per byte, so 5 MB would cost about 0.38 SUI just to write. Posting
        it to IPFS solves the cost but loses the availability guarantees Sui's validators
        provide. Walrus splits the difference. Data is stored across an independent set
        of storage nodes with a verifiable availability contract recorded on Sui.
      </p>

      <h2>2. The Red Stuff erasure code</h2>
      <p>
        Storing a blob on N storage nodes naively means each node holds the whole blob,
        which is N times more expensive and incentivizes free-riding. The textbook fix is
        erasure coding. Split the blob into k data fragments, generate N − k parity
        fragments, and you can reconstruct the original from any k. Reed-Solomon is the
        canonical choice.
      </p>

      <p>Red Stuff is a <em>two-dimensional</em> erasure code.</p>

      <ul>
        <li>The blob is split into a matrix of source symbols.</li>
        <li>Each <strong>row</strong> is encoded with a primary erasure code, each <strong>column</strong> with a secondary code.</li>
        <li>Each storage node gets one row and one column: a "primary sliver" and a "secondary sliver".</li>
      </ul>

      <p>
        Recovery works either direction. With f + 1 primary slivers, you recover the row
        encoding directly. With 2f + 1 secondary slivers, you reconstruct enough columns
        to recover the rows. The dual encoding makes Red Stuff resilient to up to f
        Byzantine storage nodes <em>and</em> efficient to repair. A single failed node
        can be replaced using only its row's worth of data, not the entire blob.
      </p>

      <Callout variant="key" locale="en">
        Red Stuff's storage overhead is around 5x (one sliver per node, across all
        nodes). Compared to whole-blob replication that would be 100x, this is a
        significant saving. Compared to a single Reed-Solomon (about 3x) it is slightly
        heavier, but it trades that for much faster repairs.
      </Callout>

      <h2>3. Encoding parameters, the real numbers</h2>
      <p>
        Red Stuff in the abstract hides its weight. Real mainnet numbers make
        the trade-offs visible.
      </p>

      <CodeBlock
        lang="text"
        filename="redstuff-params.txt"
        code={`Walrus mainnet (May 2026):
─────────────────────────────────
storage node count (committee)  n = 100
Byzantine tolerance             f = 33     // n = 3f + 1
primary sliver threshold        f + 1 = 34
secondary sliver threshold      2f + 1 = 67

12 MB blob split:
  source symbols   = 1024
  primary code     = (1024, 341) Reed-Solomon  // 3× expansion
  secondary code   = (1024, 683) Reed-Solomon  // 1.5× expansion
  total storage    = 12 MB × ~5.0 expansion
                   ≈ 60 MB across 100 nodes
                   ≈ 600 kB per node`}
      />

      <p>
        That ~5× expansion is Red Stuff in numbers. Primary code at 3× tolerates
        loss of a third of the network. Secondary code at 1.5× provides the
        consensus path's 2f+1 threshold. Multiplied: ~5× overhead. Why pay that
        when a single Reed-Solomon would settle at ~3×? Next section.
      </p>

      <h2>4. Single-node repair</h2>
      <p>
        What happens when one node fails and is replaced? If the new node had
        to re-download the whole blob to rebuild its sliver, a 12 MB blob would
        cost 60 MB of repair traffic. Across 100 nodes turning over once per
        epoch: 6 GB per epoch per blob. Untenable at Walrus scale.
      </p>

      <p>
        Red Stuff is two-dimensional precisely for this. Reconstructing a dead
        node's sliver needs only its row and its column. Around 1.2 MB out of
        the 60 MB total.
      </p>

      <CodeBlock
        lang="text"
        filename="repair.txt"
        code={`Node i dies, replaced by i′

What i held:
  primary_sliver[i]   = row i's primary code piece
  secondary_sliver[i] = column i's secondary code piece

What i′ must fetch:
  1. (k-1) other primary pieces from row i → recover row i
  2. (k-1) other secondary pieces from column i → recover column i

Transfer ≈ 2 × (k-1) × symbol_size  ≈  blob_size / n
          // 100 nodes, 60 MB blob → about 1.2 MB`}
      />

      <Callout variant="key" locale="en">
        That O(blob/n) repair is the real reason for Red Stuff. You pay ~5×
        storage to make node replacement cost shrink by 1/n. At Walrus's
        operational scale, that beats a 3× single-Reed-Solomon by a wide
        margin.
      </Callout>

      <h2>5. The actors</h2>

      <div className="not-prose grid grid-cols-1 md:grid-cols-3 gap-3 my-6">
        <Actor name="Storage nodes"           desc="Independent operators that hold slivers. Stake SUI as bond, serve reads and writes, participate in committee certificates." />
        <Actor name="Clients (users, dApps)"  desc="Encode blobs locally, distribute slivers to nodes, collect signed receipts." />
        <Actor name="The Sui system contract" desc="Tracks who is storing what for how long, settles payments, slashes nodes that fail challenges." />
      </div>

      <h2>6. Writing a blob</h2>
      <ol>
        <li>The client encodes the blob into slivers with Red Stuff. The resulting blob ID is a Merkle hash over all slivers.</li>
        <li>The client uploads each sliver to the corresponding node, indexed by the storage node's public key.</li>
        <li>The nodes return signed acknowledgements.</li>
        <li>Once 2f + 1 acknowledgements are collected, the client submits a <Chip mono>RegisterBlob</Chip> transaction to Sui with the blob ID, size, expiration epoch, and the bag of signatures.</li>
        <li>The Sui contract verifies the signature set, locks the requested storage payment, and emits a <Chip mono>BlobRegistered</Chip> event.</li>
      </ol>

      <CodeBlock
        lang="typescript"
        filename="store.ts"
        code={`import { WalrusClient } from "@mysten/walrus";

const walrus = new WalrusClient({ suiClient, packageId: WALRUS_PACKAGE });

const { blobId, certificate } = await walrus.encodeAndStore(blobBytes, {
  epochs: 30,                  // store for ~30 days
  deletable: true,             // can be unstored before expiry
});

// the certificate is sent to Sui inside the registration transaction
console.log("Stored", blobId);   // base64 hash of slivers`}
      />

      <h2>7. Reading a blob</h2>
      <p>
        Reads do not need consensus. Anyone can fetch slivers from any storage node and
        reconstruct. The client requests primary slivers first (fewer needed). If too few
        nodes respond, it falls back to secondary slivers from a wider quorum. A valid
        reconstruction is provable. The Merkle root of the recovered slivers must equal
        the on-chain blob ID.
      </p>

      <h2>8. The challenge protocol</h2>
      <p>
        Walrus runs a continuous challenge. Every epoch, a random subset of (blob, node)
        pairs is sampled. The chosen nodes must produce a fresh signed proof that they
        still hold the corresponding sliver. If they cannot, their bond is slashed
        proportionally.
      </p>

      <p>
        The proofs are succinct. A Merkle path from the sliver hash to the blob ID, plus
        a fresh signature over a challenge nonce. The challenge nonce is derived from a
        recent Sui checkpoint hash, so the node cannot precompute proofs in advance.
      </p>

      <Callout variant="info" locale="en">
        Storage proofs in Walrus are cheap because they reuse Sui's randomness beacon
        (the <code>random</code> shared object at <code>0x8</code>) as the challenge
        source. No additional VRF or randomness gadget is needed.
      </Callout>

      <h2>9. Pricing</h2>
      <p>
        Walrus charges per byte per epoch, with epochs aligned to Sui's 24-hour epoch.
        Payments are denominated in SUI (or any approved stablecoin via a swap path) and
        held in escrow until the blob expires. If a node is slashed, its stake reimburses
        any users whose blobs were affected.
      </p>

      <p>
        As of May 2026, storing 1 GB for 30 days costs around 0.3 SUI on mainnet, roughly
        $0.30. Read bandwidth is free at the protocol level (storage nodes can voluntarily
        rate-limit) because reads do not hit Sui.
      </p>

      <h2>10. The Sui integration</h2>
      <p>
        In Move, a blob is an on-chain object that references a Walrus blob ID. dApps
        treat it like any other object. Own it, share it, transfer it, attach it as a
        dynamic field.
      </p>

      <CodeBlock
        lang="move"
        filename="conceptual"
        code={`use sui::object::UID;

public struct Document has key, store {
    id: UID,
    title: String,
    blob_id: vector<u8>,    // 32-byte Walrus blob hash
    size_bytes: u64,
    storage_epoch_end: u64, // when the storage lease expires
}

public fun get_content_url(d: &Document): vector<u8> {
    // off-chain code maps blob_id to https://blob.walrus.site/<id>
    d.blob_id
}`}
      />

      <p>
        A frontend reads <Chip mono>blob_id</Chip>, requests the bytes from a public
        Walrus gateway, and renders them. The chain proves the blob exists and is being
        stored. The gateway is just a convenience path.
      </p>

      <Callout variant="good" locale="en" title="Recap">
        Walrus stores blobs across storage nodes using Red Stuff 2D erasure coding. About
        5x overhead, BFT-safe up to f Byzantine nodes, cheap repairs, and continuous
        on-chain challenges backed by Sui's randomness beacon. Payments settle on Sui,
        reads happen directly against storage nodes, and dApps see blobs as ordinary Sui
        objects with a 32-byte blob ID field.
      </Callout>
    </PageShell>
  );
}

function Actor({ name, desc }: { name: string; desc: string }) {
  return (
    <div className="rounded-xl border border-line bg-surface-soft p-4">
      <Chip tone="accent">{name}</Chip>
      <p className="text-sm text-muted leading-relaxed mt-2">{desc}</p>
    </div>
  );
}
