import { ArticlesPage } from "@/components/articles-page";
import { SiteFrame } from "@/components/site-frame";

export const metadata = { title: "전체 글 목록" };

export default function Page() {
  return (
    <SiteFrame locale="ko">
      <ArticlesPage locale="ko" />
    </SiteFrame>
  );
}
