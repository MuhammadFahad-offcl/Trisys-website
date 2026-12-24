import { formLink, type ExternalAwareLink } from "@/config/site";
import { primaryButtonClasses, type ButtonSize, type FocusRing } from "@/lib/styles";

import { Icon, type IconName } from "./icons";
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
  link = formLink,
  icon,
  onClick,
}: {
  label: string;
  size?: ButtonSize;
  focus?: FocusRing;
  className?: string;
  /** Defaults to the inquiry form. */
  link?: ExternalAwareLink;
  icon?: IconName;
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
      {icon ? <Icon name={icon} size={18} /> : null}
      <span>{label}</span>
    </SmartLink>
  );
}
