import { DeepBookArticle } from "@/articles/deepbook";
import { SiteFrame } from "@/components/site-frame";

export const metadata = { title: "DeepBook v3, 온체인 호가창" };

export default function Page() {
  return (
    <SiteFrame locale="ko">
      <DeepBookArticle locale="ko" />
    </SiteFrame>
  );
}
