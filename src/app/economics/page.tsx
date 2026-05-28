import { EconomicsArticle } from "@/articles/economics";
import { SiteFrame } from "@/components/site-frame";

export const metadata = { title: "Sui의 경제 모델" };

export default function Page() {
  return (
    <SiteFrame locale="ko">
      <EconomicsArticle locale="ko" />
    </SiteFrame>
  );
}
