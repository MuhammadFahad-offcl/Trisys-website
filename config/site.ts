import { brand, footerCopy, navCopy } from "@/content/site";
import { publicEnv } from "@/lib/public-env";

import { routes } from "./routes";

/**
 * Structural site configuration: routes, anchors and links. Copy comes from
 * `content/site.ts`; adding a nav item or footer link is a change here only.
 */

/** Section anchors on the home page (design ids). */
export const anchors = {
  pillars: "pillars",
  outcomes: "outcomes",
  workflow: "workflow",
  impact: "impact",
  bookCall: "book-call",
  contact: "contact",
  main: "main",
} as const;

/** Absolute-path anchor so links also work from /privacy, /terms and the 404 page. */
export const homeAnchor = (id: string) => `/#${id}`;

export interface NavLink {
  label: string;
  href: string;
}

/** Links whose target section can be switched off by a feature flag. */
export interface SectionVisibility {
  caseStudies: boolean;
  impact: boolean;
}

/** Drop links to sections that are hidden, so no anchor is ever dead. */
export function visibleLinks(links: readonly NavLink[], visibility: SectionVisibility): NavLink[] {
  return links.filter(
    (link) =>
      (visibility.caseStudies || link.href !== homeAnchor(anchors.outcomes)) &&
      (visibility.impact || link.href !== homeAnchor(anchors.impact)),
  );
}

export const primaryNav: readonly NavLink[] = [
  { label: navCopy.howWeHelp, href: homeAnchor(anchors.pillars) },
  { label: navCopy.caseStudies, href: homeAnchor(anchors.outcomes) },
  { label: navCopy.process, href: homeAnchor(anchors.workflow) },
  { label: navCopy.impact, href: homeAnchor(anchors.impact) },
];

export interface ExternalAwareLink {
  href: string;
  /** True when the link leaves the site and opens in a new tab. */
  external: boolean;
}

/** Every "Book a call" button leads to the inquiry form (owner, 24 Dec 2026; replaces Q17). */
export const formLink: ExternalAwareLink = {
  href: homeAnchor(anchors.contact),
  external: false,
};

/**
 * The Cal.com calendar, offered once an inquiry has been sent. Without
 * NEXT_PUBLIC_BOOKING_URL it is the form, and the confirmation leaves it out.
 */
export function resolveBookingLink(bookingUrl: string | undefined): ExternalAwareLink {
  return bookingUrl ? { href: bookingUrl, external: true } : formLink;
}

export const bookingLink: ExternalAwareLink = resolveBookingLink(publicEnv.bookingUrl);

export { routes };

export const footerNav = {
  capabilities: footerCopy.capabilities.map((label): NavLink => ({
    label,
    href: homeAnchor(anchors.pillars),
  })),
  company: [
    { label: footerCopy.company.howWeHelp, href: homeAnchor(anchors.pillars) },
    { label: footerCopy.company.workflow, href: homeAnchor(anchors.workflow) },
    { label: footerCopy.company.caseStudies, href: homeAnchor(anchors.outcomes) },
    { label: footerCopy.company.impact, href: homeAnchor(anchors.impact) },
  ] satisfies NavLink[],
  inquiryForm: { label: footerCopy.connect.inquiryForm, href: homeAnchor(anchors.contact) },
  email: { label: brand.email, href: `mailto:${brand.email}` },
  legal: [
    { label: footerCopy.legal.privacy, href: routes.privacy },
    { label: footerCopy.legal.terms, href: routes.terms },
  ] satisfies NavLink[],
} as const;
