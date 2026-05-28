import { DeployMoveArticle } from "@/articles/deploy-move-package";
import { SiteFrame } from "@/components/site-frame";

export const metadata = { title: "Move 패키지 배포" };

export default function Page() {
  return (
    <SiteFrame locale="ko">
      <DeployMoveArticle locale="ko" />
    </SiteFrame>
  );
}
