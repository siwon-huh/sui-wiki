import { MysticetiArticle } from "@/articles/mysticeti";
import { SiteFrame } from "@/components/site-frame";

export const metadata = { title: "Mysticeti Consensus" };

export default function Page() {
  return (
    <SiteFrame locale="en">
      <MysticetiArticle locale="en" />
    </SiteFrame>
  );
}
