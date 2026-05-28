import { NativeUsdcArticle } from "@/articles/native-usdc";
import { SiteFrame } from "@/components/site-frame";

export const metadata = { title: "Sui Native USDC와 스테이블코인" };

export default function Page() {
  return (
    <SiteFrame locale="ko">
      <NativeUsdcArticle locale="ko" />
    </SiteFrame>
  );
}
