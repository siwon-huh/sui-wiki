import { MoveVerifierArticle } from "@/articles/move-verifier";
import { SiteFrame } from "@/components/site-frame";

export const metadata = { title: "Move 바이트코드 검증기" };

export default function Page() {
  return (
    <SiteFrame locale="ko">
      <MoveVerifierArticle locale="ko" />
    </SiteFrame>
  );
}
