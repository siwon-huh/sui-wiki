import { MevArticle } from "@/articles/mev";
import { SiteFrame } from "@/components/site-frame";

export const metadata = { title: "MEV on Sui" };

export default function Page() {
  return (
    <SiteFrame locale="en">
      <MevArticle locale="en" />
    </SiteFrame>
  );
}
