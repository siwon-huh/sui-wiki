import { ZkLoginArticle } from "@/articles/zklogin";
import { SiteFrame } from "@/components/site-frame";

export const metadata = { title: "zkLogin" };

export default function Page() {
  return (
    <SiteFrame locale="ko">
      <ZkLoginArticle locale="ko" />
    </SiteFrame>
  );
}
