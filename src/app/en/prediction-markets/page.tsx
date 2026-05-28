import { PredictionMarketsArticle } from "@/articles/prediction-markets";
import { SiteFrame } from "@/components/site-frame";

export const metadata = { title: "Prediction Markets on Sui" };

export default function Page() {
  return (
    <SiteFrame locale="en">
      <PredictionMarketsArticle locale="en" />
    </SiteFrame>
  );
}
