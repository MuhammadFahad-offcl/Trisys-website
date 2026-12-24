import { BookCallLink } from "@/components/ui/BookCallLink";
import { Icon } from "@/components/ui/icons";
import { SmartLink } from "@/components/ui/SmartLink";
import { getContactPhone, type ContactPhone } from "@/config/phone";
import { formLink } from "@/config/site";
import { headerCopy } from "@/content/site";
import { cn } from "@/lib/cn";
import { focusRing } from "@/lib/styles";

/**
 * Contact buttons at the bottom of the screen, on phones only. Without a phone number
 * "Call / WhatsApp" leads to the inquiry form. The footer and `scroll-padding-bottom`
 * (globals.css) leave room for the bar; the consent banner takes its place while open.
 */
export function MobileContactBar({
  phone = getContactPhone(),
}: {
  /** Overridable for tests; null means no number. */
  phone?: ContactPhone | null;
} = {}) {
  const callLink = phone ? { href: phone.whatsapp, external: true } : formLink;
  return (
    <nav
      aria-label={headerCopy.quickContactLabel}
      data-mobile-contact-bar=""
      className="fixed inset-x-0 bottom-0 z-40 border-t border-outline bg-canvas px-4 pt-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] md:hidden print:hidden"
    >
      <div className="grid grid-cols-2 gap-2">
        <SmartLink
          href={callLink.href}
          external={callLink.external}
          className={cn(
            "inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xs bg-forest-green px-2 font-label text-label-md whitespace-nowrap text-on-forest-green",
            focusRing.forest,
          )}
        >
          <Icon name="call" size={18} />
          <span>{headerCopy.callOrWhatsApp}</span>
        </SmartLink>
        <BookCallLink label={headerCopy.bookCallShort} size="bar" icon="calendar_month" />
      </div>
    </nav>
  );
}
