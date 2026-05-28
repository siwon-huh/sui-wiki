import { ResourcesPage } from "@/components/resources-page";
import { SiteFrame } from "@/components/site-frame";

export const metadata = { title: "자료" };

export default function Page() {
  return (
    <SiteFrame locale="ko">
      <ResourcesPage locale="ko" />
    </SiteFrame>
  );
}
