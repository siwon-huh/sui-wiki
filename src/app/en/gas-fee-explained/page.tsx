import { GasFeeArticle } from "@/articles/gas-fee-explained";
import { SiteFrame } from "@/components/site-frame";

export const metadata = { title: "Gas, Storage, and Rebates" };

export default function Page() {
  return (
    <SiteFrame locale="en">
      <GasFeeArticle locale="en" />
    </SiteFrame>
  );
}
