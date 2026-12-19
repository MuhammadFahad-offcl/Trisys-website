import { bookingLink, type ExternalAwareLink } from "@/config/site";
import { primaryButtonClasses, type ButtonSize, type FocusRing } from "@/lib/styles";

import { SmartLink } from "./SmartLink";

/**
 * The single "Book a call" CTA used across the site (audit item 20): same gold
 * style and the same destination everywhere, only the label and size vary.
 */
export function BookCallLink({
  label,
  size = "md",
  focus = "navy",
  className,
  link = bookingLink,
  onClick,
}: {
  label: string;
  size?: ButtonSize;
  focus?: FocusRing;
  className?: string;
  /** Overridable for tests; defaults to NEXT_PUBLIC_BOOKING_URL or #contact. */
  link?: ExternalAwareLink;
  onClick?: () => void;
}) {
  return (
    <SmartLink
      href={link.href}
      external={link.external}
      className={primaryButtonClasses({ size, focus, className })}
      data-cta="book-call"
      onClick={onClick}
    >
      <span>{label}</span>
    </SmartLink>
  );
}
