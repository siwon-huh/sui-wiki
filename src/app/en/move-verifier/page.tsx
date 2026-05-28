import { MoveVerifierArticle } from "@/articles/move-verifier";
import { SiteFrame } from "@/components/site-frame";

export const metadata = { title: "The Move Bytecode Verifier" };

export default function Page() {
  return (
    <SiteFrame locale="en">
      <MoveVerifierArticle locale="en" />
    </SiteFrame>
  );
}
