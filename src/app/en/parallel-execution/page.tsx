import { ParallelExecutionArticle } from "@/articles/parallel-execution";
import { SiteFrame } from "@/components/site-frame";

export const metadata = { title: "The Parallel Execution Scheduler" };

export default function Page() {
  return (
    <SiteFrame locale="en">
      <ParallelExecutionArticle locale="en" />
    </SiteFrame>
  );
}
