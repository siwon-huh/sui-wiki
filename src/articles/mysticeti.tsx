import { PageShell } from "@/components/page-shell";
import { Callout } from "@/components/callout";
import { Chip } from "@/components/chip";
import { CodeBlock } from "@/components/code-block";
import { MysticetiDag } from "@/components/diagram/mysticeti-dag";
import { BftFailureSim } from "@/components/diagram/bft-failure-sim";
import type { Locale } from "@/i18n/locale";

const slug = "/mysticeti";

export function MysticetiArticle({ locale }: { locale: Locale }) {
  if (locale === "ko") {
    return (
      <PageShell
        locale="ko"
        slug={slug}
        kicker="09화, 프로토콜"
        title="Mysticeti, 메시지 세 번으로 끝나는 DAG 합의"
        reading="15분"
        intro={
          <>
            Mysticeti는 2024년에 Sui 메인넷에서 Narwhal + Bullshark를 대체한 뒤 지금까지
            합의 프로토콜로 돌아가고 있습니다. 일반적인 경우 메시지 세 번이면 블록을
            커밋하고, 미인증 제안으로 지연을 절반으로 줄이며, 3f + 1 중 f까지의 비잔틴
            검증자를 허용합니다. 이 챕터는 안에서 바깥으로 프로토콜을 풀어 갑니다.
          </>
        }
      >
        <MysticetiDag locale="ko" />

        <h2>1. 무대 설정</h2>
        <p>
          Sui 메인넷은 스테이크가 제각각인 약 100명의 검증자로 굴러갑니다. 신원은 한 에폭
          동안 고정이고, 24시간 경계에서 교체가 일어납니다. 합의는 <em>공유 객체</em>를
          건드리는 트랜잭션의 순서만 정하면 됩니다. 소유 객체만 다루는 트랜잭션은 빠른
          경로로 가서 Mysticeti를 아예 안 거치거든요(자세한 건{" "}
          <a href="/life-of-a-transaction">트랜잭션의 일생</a>). 그래도 메인넷 트래픽의 큰
          부분이 공유 객체를 건드리니, dApp의 체감 지연은 합의 지연이 좌우합니다.
        </p>

        <h2>2. 체인이 아니라 DAG</h2>
        <p>
          Mysticeti는 <em>DAG 기반 BFT</em> 계열에 속합니다(Narwhal, Bullshark, Shoal).
          매 라운드, 정직한 검증자는 각각 블록 하나를 제안합니다. 한 블록에는
        </p>
        <ul>
          <li>검증자의 신원과 서명,</li>
          <li>직전 라운드의 블록 중 <Chip tone="accent">2f + 1</Chip>개에 대한 참조(부모들),</li>
          <li>payload(보통 트랜잭션 인증서들의 배치)가</li>
        </ul>
        <p>들어 있습니다. 이 참조들이 방향이 있는 비순환 그래프(DAG)를 이룹니다. DAG가
          자료구조이고, 프로토콜이 할 일은 그 위에서 결정론적 선형 순서를 뽑아내는 것입니다.
        </p>

        <CodeBlock
          lang="rust"
          filename="개념도"
          code={`struct Block {
    round: Round,
    author: AuthorityIndex,
    parents: Vec<BlockRef>,         // ≥ 2f + 1, 라운드 R-1의 부모를 포함
    transactions: Vec<TxCert>,
    signature: Ed25519Signature,
}`}
        />

        <h2>3. 리더 회전과 커밋 규칙</h2>
        <p>
          한 라운드에는 하나의 <em>리더 슬롯</em>이 있습니다. 인덱스가{" "}
          <Chip mono>round % n</Chip>인 검증자가 그 자리에 앉습니다. 리더의 블록을{" "}
          <strong>커밋</strong>되었다고 선언하려면, 2f + 1명의 검증자가 라운드 R + 1에서
          그 블록을 봤다는 증거가 필요합니다. R + 1의 블록들이 들고 있는 참조 목록을
          세어, 리더를 포함한 블록의 비율을 확인하면 그 증거가 나옵니다.
        </p>

        <h2>4. 세 라운드, 세 메시지</h2>
        <p>일반 경우 Mysticeti는 단 세 라운드의 메시지 교환으로 리더를 커밋합니다.</p>

        <ol>
          <li>
            <strong>라운드 R</strong>: 리더가 라운드 R−1의 부모 2f + 1을 가리키는 블록
            <em> B</em>를 제안합니다.
          </li>
          <li>
            <strong>라운드 R + 1</strong>: 검증자들이 (대부분) <em>B</em>를 부모로 포함하는
            블록을 제안합니다. R + 1의 블록이 <em>B</em>를 참조하면 그 블록이 <em>B</em>를
            <em> 지지</em>한다고 말합니다.
          </li>
          <li>
            <strong>라운드 R + 2</strong>: 라운드 R + 2의 어떤 블록이 R + 1의 지지 블록을
            2f + 1개 보고 있다면, 그 블록을 통해 리더가 간접적으로 커밋됩니다.
          </li>
        </ol>

        <Callout variant="key" locale="ko">
          핵심 트릭. 리더는 ‘위 라운드 블록들의 자기 블록에 대한 지지표 수’를 세서
          커밋되지, 명시적으로 서명된 투표를 모아서 커밋되지 않습니다. DAG 구조가 이미 그
          지지들을 인코딩하고 있고, 알고리즘은 그걸 읽기만 하면 됩니다.
        </Callout>

        <h2>5. 미인증 제안</h2>
        <p>
          이전 DAG 프로토콜(Narwhal)은 블록 작성자가 DAG에 블록을 추가하기 전에 명시적인
          ‘가용성 인증서’를 모아야 했습니다. Mysticeti는 이 요구를 빼버립니다. 블록은
          투기적으로 추가되고, 커밋 경로의 일부로만 검증됩니다. 임계 경로에서 한 라운드의
          통신을 절약합니다. 일반 커밋 지연이 약 600 ms에서 약 300 ms로 반토막 났습니다.
        </p>

        <h2>6. 간접 커밋과 스킵 규칙</h2>
        <p>
          리더가 오프라인이거나 느리거나 악의적일 때는 어떻게 될까요? 어떤 라운드에서는
          리더 블록이 존재하지 않거나, 2f + 1 표를 못 얻습니다. Mysticeti는 <em>간접
          커밋</em>으로 처리합니다. 나중의 어떤 리더가 커밋될 때, 자기가 도달 가능하게
          지지하고 있던 미커밋 리더들도 함께 커밋합니다. 어느 미래 리더의 도달 범위에도
          들어오지 못한 리더는 스킵되고 그 자리는 최종 순서에서 비어 있습니다.
        </p>

        <p>
          ‘긴 포크 보험’이 이겁니다. 시스템이 한두 라운드 멈춰도, 미래 리더가 순서를 다시
          물고 옵니다. 누가 타임아웃을 조율하지 않아도요.
        </p>

        <h2>7. 안전성, 비공식 증명</h2>
        <p>
          ‘두 개의 충돌하는 라운드-R 리더 블록이 동시에 커밋될 수 없다’는 것이 Mysticeti의
          핵심 안전성 주장입니다. 비공식 논증.
        </p>

        <ol>
          <li>
            가정: 라운드 R의 리더 블록 B와 B′이 둘 다 커밋됐다고 하자(B ≠ B′).
          </li>
          <li>
            정의에 따라 R+1에 2f+1 stake 가중치의 ‘B 지지 블록’과 2f+1 stake의 ‘B′ 지지
            블록’이 존재.
          </li>
          <li>
            합계는 4f+2 stake. 전체 stake가 3f+1이므로 적어도 f+1 검증자가 B와 B′ 둘 다
            지지하는 블록을 같은 라운드에 만든 셈.
          </li>
          <li>
            그러나 정직한 검증자는 한 라운드에 블록을 하나만 만들고, 한 블록의 부모는
            결정론적이라 B와 B′을 동시에 부모로 가질 수 없음. 따라서 그 f+1 검증자는
            모두 비잔틴.
          </li>
          <li>
            그러나 비잔틴 stake는 f 이하라는 모델 가정에 위배. 모순. 따라서 B와 B′이
            동시에 커밋되는 일은 불가능.
          </li>
        </ol>

        <Callout variant="info" locale="ko">
          이 논증은 ‘직접 커밋’ 경우에 대한 것. 간접 커밋이 직접 커밋과 양립한다는 보조
          정리(lemma)가 별도로 있고, 합쳐서 전체 안전성이 따라옵니다. 공식 증명은
          Mysticeti 논문 §4.
        </Callout>

        <h2>8. ReputationScores, 가중치 갱신식</h2>
        <p>
          Sui가 vanilla Mysticeti 위에 얹은 메커니즘. 각 검증자 i가 라운드 R에서 ‘기대된
          행동’을 했는지 평가하고, 그 점수로 다음 epoch의 리더 회전 가중치를 조정합니다.
        </p>

        <CodeBlock
          lang="text"
          filename="rep-update.txt"
          code={`매 라운드 R에 대해, 검증자 i의 ‘성과’:
  certified(i, R) = 1 if i의 R-라운드 블록이 R+2에서 2f+1 지지를 받았다면
                    0 otherwise

윈도우 W (보통 100라운드) 평균:
  rate(i) = sum_{r in last W} certified(i, r) / W

다음 epoch의 리더 슬롯 가중치:
  weight(i) ∝ stake(i) × rate(i)^α            // α는 프로토콜 상수, ~2

규칙:
  • rate ≥ 0.9   → 정상, 가중치 유지
  • 0.5 ≤ rate < 0.9 → 점진적 감점
  • rate < 0.5  → 리더 슬롯에서 사실상 배제`}
        />

        <p>
          α의 지수가 2이기 때문에 ‘성과율이 0.7로 떨어진’ 검증자는 가중치가 약 0.49배로
          줄어듭니다. 무거운 패널티이지만 슬래시가 아니라 ‘기회 손실’이라 안전합니다.
          정직한 검증자가 일시적 네트워크 문제로 거의 영구히 망가지는 일이 없도록 합니다.
        </p>

        <h2>9. 커밋 인증서의 바이트 모양</h2>
        <p>
          ‘이 리더 블록이 커밋됐다’는 사실은 한 인증서로 묶입니다. 사실상 다음 라운드의
          블록 모음 위의 BLS aggregate signature.
        </p>

        <CodeBlock
          lang="rust"
          filename="commit-cert.rs"
          code={`struct CommitCertificate {
    leader_round: Round,
    leader_block_digest: Hash,
    voting_round: Round,                   // 보통 leader_round + 1
    aggregated_signature: BlsAggregateSig, // 2f+1 stake 가중
    bitmask: BitVec,                       // 누가 서명했는지
}

// 검증
verify(cert) =
    voting_round - leader_round == 1 &&
    sum(stake[i] for i in cert.bitmask.set_bits) >= 2*f + 1 &&
    BlsAggregateSig::verify(cert.aggregated_signature,
                            block_digests_at(voting_round, cert.bitmask))`}
        />

        <p>
          이 인증서가 light client가 ‘리더 블록이 정말 커밋됐다’를 풀노드 신뢰 없이 검증할
          수 있는 근거. Sui Bridge나 다른 light-client 기반 통합이 이 객체를 사용합니다.
        </p>

        <h2>10. Mysticeti-C와 Mysticeti-FPC</h2>
        <p>두 변종이 존재합니다.</p>

        <div className="not-prose my-6 grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="rounded-xl border border-accent-border bg-accent-bg p-4">
            <Chip tone="accent">Mysticeti-C</Chip>
            <p className="text-sm text-muted leading-relaxed mt-2">
              세 라운드로 전체 순서. Mysticeti를 채택한 체인 대부분이 기본으로 쓰는 변종.
            </p>
          </div>
          <div className="rounded-xl border border-warm-border bg-warm-bg p-4">
            <Chip tone="warm">Mysticeti-FPC</Chip>
            <p className="text-sm text-muted leading-relaxed mt-2">
              Fast Path Commit. ‘단일 키’ 갱신처럼 보이는 트랜잭션은 전체 순서가 정해지기
              전, 메시지 <strong>두 번</strong>만에 완결될 수 있습니다. Sui는 이게 굳이
              필요 없습니다. 단일 소유자 트랜잭션을 이미 합의 바깥에서 돌리니까요. 다른
              배포에서는 이 변종을 채택하기도 합니다.
            </p>
          </div>
        </div>

        <h2>11. 숫자</h2>
        <p>2026년 5월 Sui 메인넷(검증자 약 100명, 지리적으로 분산)에서:</p>

        <ul>
          <li><strong>커밋 지연 중앙값</strong>: 제출에서 인증서까지 약 390 ms.</li>
          <li><strong>블록 빈도</strong>: 검증자 한 명이 약 250 ms당 블록 하나.</li>
          <li><strong>블록 크기</strong>: 트래픽에 따라 1 ~ 4 MB.</li>
          <li><strong>체크포인트 주기</strong>: 2초마다 새 체크포인트, 5 ~ 8개의 리더 커밋을 묶음.</li>
        </ul>

        <h2>12. 실패 모드</h2>

        <BftFailureSim locale="ko" />
        <ul>
          <li>
            <strong>느린 리더.</strong> 다음 리더가 받아 갑니다. 느린 리더는 후속 리더가
            커밋될 때 간접 커밋되거나, 아무도 가리키지 않으면 스킵됩니다.
          </li>
          <li>
            <strong>이중 제안 리더.</strong> 같은 라운드에 두 제안이 있으면 DAG에서 감지됩니다.
            많아야 하나만 커밋될 수 있고(다른 쪽은 2f + 1 지지를 못 모음), equivocation은
            슬래시 사유입니다.
          </li>
          <li>
            <strong>네트워크 분할.</strong> 분할이 해소되고 리더가 다시 2f + 1 지지를 모을
            수 있을 때까지 커밋이 일어나지 않습니다. 안전성을 위해 활성을 양보합니다. 다른
            BFT 프로토콜과 동일합니다.
          </li>
        </ul>

        <Callout variant="warn" locale="ko">
          Mysticeti는 BFT입니다, 나카모토가 아닙니다. n = 3f + 1에서 f 미만의 비잔틴
          검증자에 대해 안전성을 유지합니다. 활성은 f 미만의 충돌과 부분 동기성 가정을
          함께 요구합니다(메시지는 알 수 없는 어떤 한계 안에 결국 도착한다).
        </Callout>

        <h2>13. Sui 고유 확장</h2>
        <ul>
          <li>
            <strong>평판 기반 리더 선택.</strong> 커밋을 자주 놓치는 검증자는 리더 회전
            가중치에서 떨어집니다. Sui가 vanilla Mysticeti 위에 얹은{" "}
            <code>ReputationScores</code> 메커니즘입니다.
          </li>
          <li>
            <strong>Soft bundle.</strong> 여러 공유 객체 트랜잭션을 한 블록 payload로
            묶어서, 그 묶음 단위로 전체 순서가 정해지게 합니다. 블록당 비용을 많은
            트랜잭션에 분산시킵니다.
          </li>
          <li>
            <strong>같은 위치에서 도는 빠른 경로.</strong> 빠른 경로 트랜잭션은 Mysticeti와
            같은 검증자 바이너리 안에서 함께 처리됩니다. 별도의 합의 데몬은 없고, 네트워크와
            서명 레이어를 공유합니다.
          </li>
        </ul>

        <Callout variant="good" locale="ko" title="요약">
          Mysticeti는 공유 객체 트랜잭션의 순서를, 2f + 1 부모를 가리키는 블록의 DAG를
          만들고, 라운드 단위 참조를 암묵적인 투표로 다루며, R + 1의 블록이 2f + 1만큼
          리더를 지지하면 리더를 커밋함으로써 정합니다. 일반 경우 메시지 세 번, 커밋 지연
          중앙값 약 390 ms, 간접 커밋이 느린 리더를 덮고, f 미만 비잔틴까지 BFT 안전.
        </Callout>
      </PageShell>
    );
  }

  return (
    <PageShell
      locale="en"
      slug={slug}
      kicker="Chapter 09, Protocol"
      title="Mysticeti, three-message DAG consensus"
      reading="15 min"
      intro={
        <>
          Mysticeti replaced Narwhal + Bullshark on Sui mainnet in 2024 and has been the
          consensus protocol ever since. It commits blocks in three rounds of message
          passing in the common case, supports uncertified proposals to halve latency, and
          tolerates up to <em>f</em> Byzantine validators out of <em>3f + 1</em>. This
          chapter walks the protocol from the inside out.
        </>
      }
    >
      <MysticetiDag locale="en" />

      <h2>1. The setting</h2>
      <p>
        Sui mainnet runs with around 100 validators of varying stake. Their identities are
        fixed for the epoch. Rotation happens at the 24-hour boundary. The consensus only
        needs to order transactions that touch <em>shared objects</em>. Owned-only
        transactions take the fast path and never reach Mysticeti at all (see{" "}
        <a href="/en/life-of-a-transaction">Life of a Transaction</a>). Even so, that is a
        large portion of mainnet traffic, so consensus latency dominates UX on dApps.
      </p>

      <h2>2. A DAG, not a chain</h2>
      <p>
        Mysticeti is part of the family of <em>DAG-based BFT</em> protocols (Narwhal,
        Bullshark, Shoal). In each round, every honest validator proposes one block. A
        block carries:
      </p>

      <ul>
        <li>The validator's identity and signature.</li>
        <li>References to <Chip tone="accent">2f + 1</Chip> blocks from the previous round (its parents).</li>
        <li>The payload, typically a batch of transaction certificates.</li>
      </ul>

      <p>
        These references form a directed acyclic graph. The graph is the data structure.
        The protocol's job is to extract a deterministic linear order from it.
      </p>

      <CodeBlock
        lang="rust"
        filename="conceptual"
        code={`struct Block {
    round: Round,
    author: AuthorityIndex,
    parents: Vec<BlockRef>,         // ≥ 2f + 1, including one of round-1
    transactions: Vec<TxCert>,
    signature: Ed25519Signature,
}`}
      />

      <h2>3. Leader rotation and the commit rule</h2>
      <p>
        Within a round there is a single <em>leader slot</em>. The validator whose index
        matches <Chip mono>round % n</Chip>. To declare the leader's block
        <strong> committed</strong>, the protocol needs proof that 2f + 1 validators saw
        it in round R + 1. Counting which of the round R + 1 blocks include the leader
        gives us that proof.
      </p>

      <h2>4. Three rounds, three messages</h2>
      <p>
        In the common case Mysticeti commits a leader after just three rounds of message
        exchange.
      </p>

      <ol>
        <li>
          <strong>Round R</strong>: the leader proposes block <em>B</em> referring to
          2f + 1 round-(R−1) parents.
        </li>
        <li>
          <strong>Round R + 1</strong>: validators propose blocks that (mostly) include
          <em> B</em> as a parent. A round-(R+1) block <em>supports</em> <em>B</em> if it
          references it.
        </li>
        <li>
          <strong>Round R + 2</strong>: if a round-(R+2) block sees 2f + 1 supporting
          round-(R+1) blocks, the leader is committed indirectly via that block.
        </li>
      </ol>

      <Callout variant="key" locale="en">
        The crucial trick. A leader is committed by counting <em>supporting votes for its
        block in the round above it</em>, not by gathering explicit signed votes. The DAG
        structure already encodes those supports. The algorithm just reads them off.
      </Callout>

      <h2>5. Uncertified proposals</h2>
      <p>
        Earlier DAG protocols (Narwhal) required block writers to gather an explicit
        certificate of availability before adding a block to the DAG. Mysticeti drops this
        requirement. Blocks are added speculatively and only validated as part of the
        committing path. This saves a round of communication on the critical path,
        halving the typical commit latency from about 600 ms to about 300 ms.
      </p>

      <h2>6. Indirect commits and the skipping rule</h2>
      <p>
        What happens when the leader is offline, slow, or malicious? In some rounds the
        leader's block does not exist or does not get 2f + 1 votes. Mysticeti handles
        this with an <em>indirect commit</em> rule. A later leader, once it commits, also
        commits any previously-uncommitted leaders whose blocks it reachably supports.
        Leaders that no future leader reaches are skipped. Their slot is empty in the
        final order.
      </p>

      <p>
        That is the "long fork" insurance. When the system stalls for one or two rounds,
        a future leader brings the order back without anyone having to coordinate
        timeouts.
      </p>

      <h2>7. Safety, an informal proof</h2>
      <p>
        Mysticeti's central safety claim: two conflicting leader blocks at the
        same round can never both commit. The argument.
      </p>

      <ol>
        <li>
          Assume leader blocks B and B′ at round R both commit (B ≠ B′).
        </li>
        <li>
          By definition, R+1 contains 2f+1 stake supporting B and 2f+1 stake
          supporting B′.
        </li>
        <li>
          That sums to 4f+2 stake against a total of 3f+1. So at least f+1
          validators produced blocks in R+1 that support both B and B′.
        </li>
        <li>
          But an honest validator makes one block per round, and a block's
          parents are deterministic. Supporting both B and B′ at the same
          round means cheating. So those f+1 validators are all Byzantine.
        </li>
        <li>
          By assumption Byzantine stake is at most f. Contradiction. Both
          commits cannot happen.
        </li>
      </ol>

      <Callout variant="info" locale="en">
        That argument is the direct-commit case. A separate lemma covers the
        indirect-commit case and shows it never collides with a direct commit.
        Together they imply full safety. Formal proof: Mysticeti paper §4.
      </Callout>

      <h2>8. ReputationScores, the weighting formula</h2>
      <p>
        Sui's overlay on vanilla Mysticeti. Each validator i is graded on
        whether its round-R block got the expected support, and that score
        adjusts the next epoch's leader-rotation weight.
      </p>

      <CodeBlock
        lang="text"
        filename="rep-update.txt"
        code={`For each round R, validator i's performance:
  certified(i, R) = 1 if i's R-round block got 2f+1 support at R+2
                    0 otherwise

Average over a window W (usually 100 rounds):
  rate(i) = sum_{r in last W} certified(i, r) / W

Next epoch's leader-slot weight:
  weight(i) ∝ stake(i) × rate(i)^α            // α ≈ 2

Rules:
  • rate ≥ 0.9   → healthy, full weight
  • 0.5 ≤ rate < 0.9 → graded penalty
  • rate < 0.5  → effectively removed from the leader pool`}
      />

      <p>
        With α=2, a validator at rate 0.7 has its weight cut to about 0.49×.
        Heavy penalty, but not slashing. Lost opportunity, not lost stake.
        Honest validators with a temporary network issue can recover.
      </p>

      <h2>9. Commit certificate, byte shape</h2>
      <p>
        "This leader block committed" is bundled into one certificate. It is a
        BLS aggregate signature over the round of supporting blocks.
      </p>

      <CodeBlock
        lang="rust"
        filename="commit-cert.rs"
        code={`struct CommitCertificate {
    leader_round: Round,
    leader_block_digest: Hash,
    voting_round: Round,                   // typically leader_round + 1
    aggregated_signature: BlsAggregateSig, // 2f+1 stake-weighted
    bitmask: BitVec,                       // which validators signed
}

// Verify
verify(cert) =
    voting_round - leader_round == 1 &&
    sum(stake[i] for i in cert.bitmask.set_bits) >= 2*f + 1 &&
    BlsAggregateSig::verify(cert.aggregated_signature,
                            block_digests_at(voting_round, cert.bitmask))`}
      />

      <p>
        This is what a light client checks to know a leader block really
        committed without trusting a full node. Sui Bridge and other
        light-client-based integrations consume this exact object.
      </p>

      <h2>10. Mysticeti-C and Mysticeti-FPC</h2>
      <p>Two variants of the protocol exist.</p>

      <div className="not-prose my-6 grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="rounded-xl border border-accent-border bg-accent-bg p-4">
          <Chip tone="accent">Mysticeti-C</Chip>
          <p className="text-sm text-muted leading-relaxed mt-2">
            Total order in three rounds. The variant most chains using Mysticeti deploy by
            default.
          </p>
        </div>
        <div className="rounded-xl border border-warm-border bg-warm-bg p-4">
          <Chip tone="warm">Mysticeti-FPC</Chip>
          <p className="text-sm text-muted leading-relaxed mt-2">
            Fast Path Commit. Transactions that look like "single-key" updates can
            finalize in just <strong>two</strong> messages, even before the total order is
            fixed. Sui does not need this because it already runs single-owner
            transactions outside consensus, but other deployments are adopting it.
          </p>
        </div>
      </div>

      <h2>11. Numbers</h2>
      <p>
        On Sui mainnet in May 2026, with about 100 validators distributed geographically:
      </p>

      <ul>
        <li><strong>Median commit latency</strong>: 390 ms from submission to certificate.</li>
        <li><strong>Block frequency</strong>: roughly one block per validator per 250 ms.</li>
        <li><strong>Block size</strong>: 1 to 4 MB depending on traffic.</li>
        <li><strong>Checkpoint cadence</strong>: a new checkpoint every 2 s, aggregating 5 to 8 leader commits.</li>
      </ul>

      <h2>12. Failure modes</h2>

      <BftFailureSim locale="en" />

      <ul>
        <li>
          <strong>Slow leader.</strong> The next leader picks up. The slow leader is
          committed indirectly when its successor commits, or skipped if no successor
          references it.
        </li>
        <li>
          <strong>Equivocating leader.</strong> Two proposals for the same round are
          detectable from the DAG. At most one can ever be committed (the other is missing
          2f + 1 supports). Equivocation is slashable.
        </li>
        <li>
          <strong>Network partition.</strong> No commit happens until the partition heals
          and a leader can again gather 2f + 1 supports. Liveness is sacrificed for safety,
          as in any BFT protocol.
        </li>
      </ul>

      <Callout variant="warn" locale="en">
        Mysticeti is BFT, not nakamoto. Safety holds against fewer than f Byzantine
        validators (where 3f + 1 = n). Liveness requires fewer than f crashed validators
        <em> and</em> a partial synchrony assumption: messages eventually get through
        within some unknown bound.
      </Callout>

      <h2>13. Sui-specific extensions</h2>

      <ul>
        <li>
          <strong>Reputation-aware leader election.</strong> Validators that consistently
          miss commits get demoted in the leader rotation weighting. This is the
          <code> ReputationScores</code> mechanism Sui ships on top of vanilla Mysticeti.
        </li>
        <li>
          <strong>Soft bundles.</strong> Validators bundle multiple shared-object
          transactions into a single block payload, which is then totally ordered as a
          unit. This amortizes the per-block cost across many transactions.
        </li>
        <li>
          <strong>Co-located fast path.</strong> Fast-path transactions are processed
          alongside Mysticeti by the same validator binary. There is no separate consensus
          daemon. Both share the network and signing layer.
        </li>
      </ul>

      <Callout variant="good" locale="en" title="Recap">
        Mysticeti orders shared-object transactions by building a DAG where each block
        points at 2f + 1 parents, treating round-by-round references as implicit votes,
        and committing a leader when 2f + 1 round-(R+1) blocks support it. Three messages
        in the common case, about 390 ms median commit, indirect commits cover slow
        leaders, and BFT-safe up to f Byzantine validators.
      </Callout>
    </PageShell>
  );
}
