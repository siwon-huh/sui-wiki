import { WalletSeedArticle } from "@/articles/wallet-seed-phrase";
import { SiteFrame } from "@/components/site-frame";

export const metadata = { title: "Wallets, Seeds, and zkLogin" };

export default function Page() {
  return (
    <SiteFrame locale="en">
      <WalletSeedArticle locale="en" />
    </SiteFrame>
  );
}
