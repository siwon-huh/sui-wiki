import { GasFeeArticle } from "@/articles/gas-fee-explained";
import { SiteFrame } from "@/components/site-frame";

export const metadata = { title: "가스, 스토리지, 그리고 환급" };

export default function Page() {
  return (
    <SiteFrame locale="ko">
      <GasFeeArticle locale="ko" />
    </SiteFrame>
  );
}
