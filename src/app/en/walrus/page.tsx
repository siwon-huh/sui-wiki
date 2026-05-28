import { WalrusArticle } from "@/articles/walrus";
import { SiteFrame } from "@/components/site-frame";

export const metadata = { title: "Walrus Storage" };

export default function Page() {
  return (
    <SiteFrame locale="en">
      <WalrusArticle locale="en" />
    </SiteFrame>
  );
}
