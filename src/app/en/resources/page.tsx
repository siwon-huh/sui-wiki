import { ResourcesPage } from "@/components/resources-page";
import { SiteFrame } from "@/components/site-frame";

export const metadata = { title: "Resources" };

export default function Page() {
  return (
    <SiteFrame locale="en">
      <ResourcesPage locale="en" />
    </SiteFrame>
  );
}
