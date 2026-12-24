import { CookieSettingsButton } from "@/components/consent/CookieSettingsButton";
import { Logo } from "@/components/ui/Logo";
import { SmartLink } from "@/components/ui/SmartLink";
import { getFeatures, type Features } from "@/config/features";
import { footerNav, formLink, routes, visibleLinks, type NavLink } from "@/config/site";
import { consentCopy, footerCopy } from "@/content/site";
import { cn } from "@/lib/cn";
import { publicEnv } from "@/lib/public-env";
import { focusRing } from "@/lib/styles";

// Tap targets (owner decision, 19 Dec 2026): 44px tall on touch-sized screens,
// 24px minimum (WCAG 2.2 AA 2.5.8) from md up to keep the design's spacing.
const linkClasses = cn(
  "inline-flex min-h-11 items-center font-body text-body-sm text-outline transition-colors duration-state-change hover:text-on-deep-navy md:min-h-6",
  focusRing.gold,
);

/**
 * Column heading. The design uses h3 with no h2 above it; ARD §8.3 requires a
 * valid outline, so these are h2 with the same visual style.
 */
function ColumnHeading({ id, children }: { id: string; children: string }) {
  return (
    <h2 id={id} className="font-headline text-label-md text-warm-gold">
      {children}
    </h2>
  );
}

function LinkList({ links, labelledBy }: { links: readonly NavLink[]; labelledBy: string }) {
  return (
    <ul className="flex flex-col gap-2.5" aria-labelledby={labelledBy}>
      {links.map((link) => (
        <li key={link.label}>
          <a href={link.href} className={linkClasses}>
            {link.label}
          </a>
        </li>
      ))}
    </ul>
  );
}

/** Site footer (design l. 986–1048, ARD FR-10). Extra room below on phones for MobileContactBar. */
export function Footer({
  features = getFeatures(),
  consentBanner = publicEnv.consentBanner,
}: { features?: Features; consentBanner?: boolean } = {}) {
  return (
    <footer className="bg-deep-navy pt-16 pb-32 text-on-deep-navy md:pb-10">
      <div className="mx-auto max-w-[1160px] px-page-margin">
        <div className="grid grid-cols-1 gap-10 border-b border-deep-navy-hover pb-12 md:grid-cols-12">
          <div className="flex flex-col gap-4 md:col-span-4">
            <a
              href={routes.home}
              className={cn(
                "flex min-h-11 w-fit items-center",
                focusRing.light,
                "focus-visible:outline-offset-4",
              )}
            >
              <Logo tone="light" />
            </a>
            <p className="max-w-xs font-body text-body-sm text-pretty text-outline">
              {footerCopy.blurb}
            </p>
          </div>

          <div className="flex flex-col gap-3 md:col-span-3">
            <ColumnHeading id="footer-capabilities">
              {footerCopy.columns.capabilities}
            </ColumnHeading>
            <LinkList links={footerNav.capabilities} labelledBy="footer-capabilities" />
          </div>

          <div className="flex flex-col gap-3 md:col-span-2">
            <ColumnHeading id="footer-company">{footerCopy.columns.company}</ColumnHeading>
            <LinkList
              links={visibleLinks(footerNav.company, features)}
              labelledBy="footer-company"
            />
          </div>

          <div className="flex flex-col gap-3 md:col-span-3">
            <ColumnHeading id="footer-connect">{footerCopy.columns.connect}</ColumnHeading>
            <ul className="flex flex-col gap-2.5" aria-labelledby="footer-connect">
              <li>
                <SmartLink
                  href={formLink.href}
                  external={formLink.external}
                  className={linkClasses}
                  data-cta="book-call"
                >
                  {footerCopy.connect.bookCall}
                </SmartLink>
              </li>
              <li>
                <a href={footerNav.inquiryForm.href} className={linkClasses}>
                  {footerNav.inquiryForm.label}
                </a>
              </li>
              <li>
                <a href={footerNav.email.href} className={linkClasses}>
                  {footerNav.email.label}
                </a>
              </li>
              <li>
                <span className="font-body text-body-sm text-outline">
                  {footerCopy.connect.responseTime}
                </span>
              </li>
            </ul>
          </div>
        </div>

        <div className="flex flex-col items-start justify-between gap-4 pt-8 sm:flex-row sm:items-center">
          <p className="font-body text-body-sm text-outline">{footerCopy.copyright}</p>
          <nav aria-label={footerCopy.legalNavLabel}>
            <ul className="flex flex-wrap items-center gap-x-6">
              {footerNav.legal.map((link) => (
                <li key={link.href}>
                  <a href={link.href} className={linkClasses}>
                    {link.label}
                  </a>
                </li>
              ))}
              {consentBanner ? (
                <li>
                  <CookieSettingsButton
                    label={consentCopy.settings}
                    className={cn(linkClasses, "cursor-pointer")}
                  />
                </li>
              ) : null}
            </ul>
          </nav>
        </div>
      </div>
    </footer>
  );
}
