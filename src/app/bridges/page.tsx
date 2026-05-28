import { BridgesArticle } from "@/articles/bridges";
import { SiteFrame } from "@/components/site-frame";

export const metadata = { title: "브리지, 그리고 ‘넘는다’는 어려움" };

export default function Page() {
  return (
    <SiteFrame locale="ko">
      <BridgesArticle locale="ko" />
    </SiteFrame>
  );
}
