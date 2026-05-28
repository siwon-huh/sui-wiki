import { AboutPage } from "@/components/about-page";
import { SiteFrame } from "@/components/site-frame";

export const metadata = { title: "About" };

export default function Page() {
  return (
    <SiteFrame locale="en">
      <AboutPage locale="en" />
    </SiteFrame>
  );
}
