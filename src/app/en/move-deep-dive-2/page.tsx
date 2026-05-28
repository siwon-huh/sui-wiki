import { MoveDeepDive2Article } from "@/articles/move-deep-dive-2";
import { SiteFrame } from "@/components/site-frame";

export const metadata = { title: "Move Deep Dive II, PTBs" };

export default function Page() {
  return (
    <SiteFrame locale="en">
      <MoveDeepDive2Article locale="en" />
    </SiteFrame>
  );
}
