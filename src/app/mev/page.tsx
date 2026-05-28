import { MevArticle } from "@/articles/mev";
import { SiteFrame } from "@/components/site-frame";

export const metadata = { title: "Sui에서의 MEV" };

export default function Page() {
  return (
    <SiteFrame locale="ko">
      <MevArticle locale="ko" />
    </SiteFrame>
  );
}
