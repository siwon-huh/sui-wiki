import { NativeUsdcArticle } from "@/articles/native-usdc";
import { SiteFrame } from "@/components/site-frame";

export const metadata = { title: "Sui Native USDC and Stablecoins" };

export default function Page() {
  return (
    <SiteFrame locale="en">
      <NativeUsdcArticle locale="en" />
    </SiteFrame>
  );
}
