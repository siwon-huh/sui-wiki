import { AccountAbstractionArticle } from "@/articles/account-abstraction";
import { SiteFrame } from "@/components/site-frame";

export const metadata = { title: "Account Abstraction by Construction" };

export default function Page() {
  return (
    <SiteFrame locale="en">
      <AccountAbstractionArticle locale="en" />
    </SiteFrame>
  );
}
