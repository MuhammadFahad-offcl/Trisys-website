import { BookCallLink } from "@/components/ui/BookCallLink";
import { Logo } from "@/components/ui/Logo";
import { getFeatures, type Features } from "@/config/features";
import { primaryNav, routes, visibleLinks } from "@/config/site";
import { headerCopy } from "@/content/site";
import { cn } from "@/lib/cn";
import { focusRing } from "@/lib/styles";

import { MobileNav } from "./MobileNav";

const navLinkClasses = cn(
  "relative py-1 font-label text-label-md text-deep-navy transition-colors duration-state-change hover:text-forest-green",
  // Gold underline grows on hover and on keyboard focus (design l. 265).
  "after:absolute after:bottom-0 after:left-0 after:h-0.5 after:w-0 after:bg-warm-gold after:transition-all after:duration-200 after:content-['']",
  "hover:after:w-full focus-visible:after:w-full",
  focusRing.navy,
);

/**
 * Sticky 72 px header (design l. 249–289, ARD FR-1). Server Component; only the
 * mobile drawer is interactive. The shadow after scrolling is driven by the
 * `data-scrolled` attribute that ScrollProgress sets on <html>.
 */
export function Header({ features = getFeatures() }: { features?: Features } = {}) {
  const links = visibleLinks(primaryNav, features);
  return (
    <header className="site-header sticky top-0 z-50 h-[72px] border-b border-outline-subtle bg-canvas/95 backdrop-blur-xs transition-shadow duration-state-change">
      <div className="mx-auto flex h-full max-w-[1160px] items-center justify-between gap-gutter-lg px-page-margin">
        {/* Name comes from the visible wordmark (WCAG 2.5.3 Label in Name). */}
        <a
          href={routes.home}
          className={cn(
            "group flex min-h-11 items-center",
            focusRing.navy,
            "focus-visible:outline-offset-4",
          )}
        >
          <Logo tone="dark" />
        </a>

        <nav aria-label={headerCopy.primaryNavLabel} className="hidden items-center gap-8 md:flex">
          {links.map((link) => (
            <a key={link.href} href={link.href} className={navLinkClasses}>
              {link.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-3">
          {/* Visibility lives on a wrapper: `hidden` on the button itself would
              lose to its own `inline-flex` and show it on phones. */}
          <div className="hidden sm:block">
            <BookCallLink label={headerCopy.bookCall} size="sm" />
          </div>
          <MobileNav
            links={links}
            toggleLabel={headerCopy.menuToggle}
            navLabel={headerCopy.mobileNavLabel}
            cta={<BookCallLink label={headerCopy.bookCall} size="sm" className="mt-1" />}
          />
        </div>
      </div>
    </header>
  );
}
