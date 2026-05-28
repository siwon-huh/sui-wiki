import { AccountAbstractionArticle } from "@/articles/account-abstraction";
import { SiteFrame } from "@/components/site-frame";

export const metadata = { title: "처음부터 계정 추상화" };

export default function Page() {
  return (
    <SiteFrame locale="ko">
      <AccountAbstractionArticle locale="ko" />
    </SiteFrame>
  );
}
