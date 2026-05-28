import { HomePage } from "@/components/home-page";
import { SiteFrame } from "@/components/site-frame";

export const metadata = { title: "SUIVIZ, Interactive Visual Sui Explainer" };

export default function Page() {
  return (
    <SiteFrame locale="en">
      <HomePage locale="en" />
    </SiteFrame>
  );
}
