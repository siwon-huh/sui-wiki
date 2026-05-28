import { MoveDeepDive1Article } from "@/articles/move-deep-dive-1";
import { SiteFrame } from "@/components/site-frame";

export const metadata = { title: "Move 심화 1편, 객체" };

export default function Page() {
  return (
    <SiteFrame locale="ko">
      <MoveDeepDive1Article locale="ko" />
    </SiteFrame>
  );
}
