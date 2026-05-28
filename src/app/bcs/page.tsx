import { BcsArticle } from "@/articles/bcs";
import { SiteFrame } from "@/components/site-frame";

export const metadata = { title: "BCS, Sui의 직렬화 언어" };

export default function Page() {
  return (
    <SiteFrame locale="ko">
      <BcsArticle locale="ko" />
    </SiteFrame>
  );
}
