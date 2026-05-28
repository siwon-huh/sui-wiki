import { BridgesArticle } from "@/articles/bridges";
import { SiteFrame } from "@/components/site-frame";

export const metadata = { title: "Bridges and the Hard Problem of Crossing" };

export default function Page() {
  return (
    <SiteFrame locale="en">
      <BridgesArticle locale="en" />
    </SiteFrame>
  );
}
