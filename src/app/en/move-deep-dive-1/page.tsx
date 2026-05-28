import { MoveDeepDive1Article } from "@/articles/move-deep-dive-1";
import { SiteFrame } from "@/components/site-frame";

export const metadata = { title: "Move Deep Dive I, Objects" };

export default function Page() {
  return (
    <SiteFrame locale="en">
      <MoveDeepDive1Article locale="en" />
    </SiteFrame>
  );
}
