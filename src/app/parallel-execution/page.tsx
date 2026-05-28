import { ParallelExecutionArticle } from "@/articles/parallel-execution";
import { SiteFrame } from "@/components/site-frame";

export const metadata = { title: "병렬 실행 스케줄러" };

export default function Page() {
  return (
    <SiteFrame locale="ko">
      <ParallelExecutionArticle locale="ko" />
    </SiteFrame>
  );
}
