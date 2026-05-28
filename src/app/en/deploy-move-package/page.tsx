import { DeployMoveArticle } from "@/articles/deploy-move-package";
import { SiteFrame } from "@/components/site-frame";

export const metadata = { title: "Publishing a Move Package" };

export default function Page() {
  return (
    <SiteFrame locale="en">
      <DeployMoveArticle locale="en" />
    </SiteFrame>
  );
}
