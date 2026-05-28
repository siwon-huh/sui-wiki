import { EconomicsArticle } from "@/articles/economics";
import { SiteFrame } from "@/components/site-frame";

export const metadata = { title: "The Sui Economic Model" };

export default function Page() {
  return (
    <SiteFrame locale="en">
      <EconomicsArticle locale="en" />
    </SiteFrame>
  );
}
