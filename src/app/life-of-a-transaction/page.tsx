import { LifeOfATransactionArticle } from "@/articles/life-of-a-transaction";
import { SiteFrame } from "@/components/site-frame";

export const metadata = { title: "트랜잭션의 일생" };

export default function Page() {
  return (
    <SiteFrame locale="ko">
      <LifeOfATransactionArticle locale="ko" />
    </SiteFrame>
  );
}
