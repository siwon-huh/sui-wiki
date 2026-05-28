import { AboutPage } from "@/components/about-page";
import { SiteFrame } from "@/components/site-frame";

export const metadata = { title: "소개" };

export default function Page() {
  return (
    <SiteFrame locale="ko">
      <AboutPage locale="ko" />
    </SiteFrame>
  );
}
