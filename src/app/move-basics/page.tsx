import { MoveBasicsArticle } from "@/articles/move-basics";
import { SiteFrame } from "@/components/site-frame";

export const metadata = { title: "Move 기초" };

export default function Page() {
  return (
    <SiteFrame locale="ko">
      <MoveBasicsArticle locale="ko" />
    </SiteFrame>
  );
}
