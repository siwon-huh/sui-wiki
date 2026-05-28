import { PredictionMarketsArticle } from "@/articles/prediction-markets";
import { SiteFrame } from "@/components/site-frame";

export const metadata = { title: "Sui로 만드는 예측 시장" };

export default function Page() {
  return (
    <SiteFrame locale="ko">
      <PredictionMarketsArticle locale="ko" />
    </SiteFrame>
  );
}
