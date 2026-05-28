import { MoveBasicsArticle } from "@/articles/move-basics";
import { SiteFrame } from "@/components/site-frame";

export const metadata = { title: "Move Basics" };

export default function Page() {
  return (
    <SiteFrame locale="en">
      <MoveBasicsArticle locale="en" />
    </SiteFrame>
  );
}
