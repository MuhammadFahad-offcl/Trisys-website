import { BookCallLink } from "@/components/ui/BookCallLink";
import { Icon } from "@/components/ui/icons";
import { SmartLink } from "@/components/ui/SmartLink";
import { bookingLink, routes, type ExternalAwareLink } from "@/config/site";
import {
  brand,
  budgetLabels,
  inquiryApiCopy,
  inquiryFormCopy as copy,
  inquiryTypeLabels,
  serviceLabels,
} from "@/content/site";
import { publicEnv } from "@/lib/public-env";
import { BUDGET_RANGES, INQUIRY_TYPES, SERVICES } from "@/lib/schema";
import { textLinkClasses } from "@/lib/styles";

import { InquiryForm } from "./InquiryForm";

/** Card around the inquiry form (design l. 902). Hands the client form all of its copy. */
export function InquiryPanel({
  turnstileSiteKey = publicEnv.turnstileSiteKey,
  booking = bookingLink,
}: {
  /** Both overridable for tests. */
  turnstileSiteKey?: string;
  booking?: ExternalAwareLink;
}) {
  return (
    <div
      data-inquiry-card=""
      className="border border-t-4 border-outline-subtle border-t-deep-navy bg-canvas p-5 sm:p-8 lg:p-10"
    >
      <noscript>
        <p className="mb-6 border border-outline-subtle bg-mist p-4 font-body text-body-sm text-deep-navy">
          {copy.noScript}{" "}
          <a href={`mailto:${brand.email}`} className={textLinkClasses}>
            {brand.email}
          </a>
        </p>
      </noscript>
      <InquiryForm
        copy={copy}
        failureMessages={inquiryApiCopy}
        email={brand.email}
        inquiryTypeOptions={INQUIRY_TYPES.map((value) => ({
          value,
          label: inquiryTypeLabels[value],
        }))}
        serviceOptions={SERVICES.map((value) => ({ value, label: serviceLabels[value] }))}
        budgetOptions={BUDGET_RANGES.map((value) => ({ value, label: budgetLabels[value] }))}
        turnstileSiteKey={turnstileSiteKey}
        privacyLink={
          // A new tab, so that reading the policy does not cost visitors what they typed.
          <SmartLink href={routes.privacy} external className={textLinkClasses}>
            {copy.privacyPolicy}
          </SmartLink>
        }
        confirmation={
          <div className="flex flex-col gap-6">
            <p className="flex items-center gap-3 border border-forest-green bg-forest-green-tint p-4 font-body text-body-sm text-forest-green">
              <Icon name="check_box" size={20} className="shrink-0" />
              {copy.success}
            </p>
            {/* Without a booking URL the link would only lead back to this section. */}
            {booking.external ? (
              <div className="flex flex-col items-start gap-3">
                <p className="font-headline text-title-md text-deep-navy">{copy.skipTheWait}</p>
                <BookCallLink label={copy.bookNow} link={booking} />
              </div>
            ) : null}
          </div>
        }
      />
    </div>
  );
}
