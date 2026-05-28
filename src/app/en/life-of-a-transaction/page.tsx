import { LifeOfATransactionArticle } from "@/articles/life-of-a-transaction";
import { SiteFrame } from "@/components/site-frame";

export const metadata = { title: "Life of a Sui Transaction" };

export default function Page() {
  return (
    <SiteFrame locale="en">
      <LifeOfATransactionArticle locale="en" />
    </SiteFrame>
  );
}
