import Link from "next/link";
import { dict } from "@/i18n/dict";
import { prefix, type Locale } from "@/i18n/locale";
import { topics } from "@/lib/topics";

export function Footer({ locale }: { locale: Locale }) {
  const d = dict(locale);
  const tFor = (slug: string) =>
    topics.find((x) => x.slug === slug)?.title[locale] ?? slug;

  return (
    <footer className="border-t border-line mt-32">
      <div className="mx-auto max-w-6xl px-6 py-14 grid grid-cols-2 md:grid-cols-4 gap-8 text-sm">
        <div>
          <div className="text-ink font-semibold mb-3">SUIVIZ</div>
          <p className="text-muted leading-relaxed">{d.footer.tagline}</p>
        </div>
        <div>
          <div className="text-ink font-semibold mb-3">{d.footer.learn}</div>
          <ul className="space-y-1.5 text-muted">
            <li><Link href={prefix(locale, "/life-of-a-transaction")} className="hover:text-ink">{tFor("/life-of-a-transaction")}</Link></li>
            <li><Link href={prefix(locale, "/gas-fee-explained")} className="hover:text-ink">{tFor("/gas-fee-explained")}</Link></li>
            <li><Link href={prefix(locale, "/mysticeti")} className="hover:text-ink">{tFor("/mysticeti")}</Link></li>
            <li><Link href={prefix(locale, "/zklogin")} className="hover:text-ink">{tFor("/zklogin")}</Link></li>
          </ul>
        </div>
        <div>
          <div className="text-ink font-semibold mb-3">{d.footer.move}</div>
          <ul className="space-y-1.5 text-muted">
            <li><Link href={prefix(locale, "/move-basics")} className="hover:text-ink">{tFor("/move-basics")}</Link></li>
            <li><Link href={prefix(locale, "/move-deep-dive-1")} className="hover:text-ink">{tFor("/move-deep-dive-1")}</Link></li>
            <li><Link href={prefix(locale, "/move-deep-dive-2")} className="hover:text-ink">{tFor("/move-deep-dive-2")}</Link></li>
            <li><Link href={prefix(locale, "/deploy-move-package")} className="hover:text-ink">{tFor("/deploy-move-package")}</Link></li>
          </ul>
        </div>
        <div>
          <div className="text-ink font-semibold mb-3">{d.footer.project}</div>
          <ul className="space-y-1.5 text-muted">
            <li><Link href={prefix(locale, "/about")} className="hover:text-ink">{dict(locale).nav.about}</Link></li>
            <li><Link href={prefix(locale, "/articles")} className="hover:text-ink">{d.footer.allArticles}</Link></li>
            <li><Link href={prefix(locale, "/resources")} className="hover:text-ink">{dict(locale).nav.resources}</Link></li>
            <li>
              <a href="https://docs.sui.io" target="_blank" rel="noreferrer" className="hover:text-ink">
                {d.footer.suiDocs} ↗
              </a>
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-line py-6 text-xs text-muted">
        <div className="mx-auto max-w-6xl px-6 flex items-center justify-between">
          <span>© 2026 SUIVIZ. {d.footer.not_affiliated}</span>
          <span className="font-mono">v0.1 / mainnet-protocol-86</span>
        </div>
      </div>
    </footer>
  );
}
