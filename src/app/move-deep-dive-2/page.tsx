import { MoveDeepDive2Article } from "@/articles/move-deep-dive-2";
import { SiteFrame } from "@/components/site-frame";

export const metadata = { title: "Move 심화 2편, PTB" };

export default function Page() {
  return (
    <SiteFrame locale="ko">
      <MoveDeepDive2Article locale="ko" />
    </SiteFrame>
  );
}
