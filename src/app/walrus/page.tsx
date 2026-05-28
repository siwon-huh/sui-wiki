import { WalrusArticle } from "@/articles/walrus";
import { SiteFrame } from "@/components/site-frame";

export const metadata = { title: "Walrus 스토리지" };

export default function Page() {
  return (
    <SiteFrame locale="ko">
      <WalrusArticle locale="ko" />
    </SiteFrame>
  );
}
