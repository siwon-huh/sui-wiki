import { HomePage } from "@/components/home-page";
import { SiteFrame } from "@/components/site-frame";

export default function Page() {
  return (
    <SiteFrame locale="ko">
      <HomePage locale="ko" />
    </SiteFrame>
  );
}
