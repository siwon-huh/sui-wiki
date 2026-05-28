import { ArticlesPage } from "@/components/articles-page";
import { SiteFrame } from "@/components/site-frame";

export const metadata = { title: "All articles" };

export default function Page() {
  return (
    <SiteFrame locale="en">
      <ArticlesPage locale="en" />
    </SiteFrame>
  );
}
