import { DeepBookArticle } from "@/articles/deepbook";
import { SiteFrame } from "@/components/site-frame";

export const metadata = { title: "DeepBook v3, the On-Chain CLOB" };

export default function Page() {
  return (
    <SiteFrame locale="en">
      <DeepBookArticle locale="en" />
    </SiteFrame>
  );
}
