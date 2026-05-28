import { WalletSeedArticle } from "@/articles/wallet-seed-phrase";
import { SiteFrame } from "@/components/site-frame";

export const metadata = { title: "지갑, 시드, 그리고 zkLogin" };

export default function Page() {
  return (
    <SiteFrame locale="ko">
      <WalletSeedArticle locale="ko" />
    </SiteFrame>
  );
}
