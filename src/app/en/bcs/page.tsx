import { BcsArticle } from "@/articles/bcs";
import { SiteFrame } from "@/components/site-frame";

export const metadata = { title: "BCS, Sui's Wire Format" };

export default function Page() {
  return (
    <SiteFrame locale="en">
      <BcsArticle locale="en" />
    </SiteFrame>
  );
}
