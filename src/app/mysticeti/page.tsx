import { MysticetiArticle } from "@/articles/mysticeti";
import { SiteFrame } from "@/components/site-frame";

export const metadata = { title: "Mysticeti 합의" };

export default function Page() {
  return (
    <SiteFrame locale="ko">
      <MysticetiArticle locale="ko" />
    </SiteFrame>
  );
}
