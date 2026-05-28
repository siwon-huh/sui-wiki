import { Nav } from "@/components/nav";
import { Footer } from "@/components/footer";
import type { Locale } from "@/i18n/locale";
import { ReactNode } from "react";

export function SiteFrame({
  locale,
  children,
}: {
  locale: Locale;
  children: ReactNode;
}) {
  return (
    <>
      <Nav locale={locale} />
      <main className="relative">{children}</main>
      <Footer locale={locale} />
    </>
  );
}
