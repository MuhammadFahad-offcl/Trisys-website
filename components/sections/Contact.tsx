import type { ReactNode } from "react";

import { Icon, type IconName } from "@/components/ui/icons";
import { Container, Eyebrow, SectionHeading } from "@/components/ui/Section";
import { getContactPhone, type ContactPhone } from "@/config/phone";
import { anchors } from "@/config/site";
import { brand, contactCopy } from "@/content/site";
import { cn } from "@/lib/cn";
import { focusRing } from "@/lib/styles";

function ContactRow({
  icon,
  label,
  children,
}: {
  icon: IconName;
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="flex items-center gap-3">
      <Icon name={icon} size={20} className="shrink-0 text-deep-navy" />
      <div className="flex flex-col">
        <span className="font-label text-label-sm text-on-surface-muted">{label}</span>
        {children}
      </div>
    </div>
  );
}

const contactLinkClasses = cn(
  "inline-flex min-h-11 items-center font-label text-label-md text-deep-navy transition-colors duration-state-change hover:text-forest-green md:min-h-6",
  focusRing.navy,
);

/** Contact section (design l. 858–974): information column, and the inquiry form as `form`. */
export function Contact({
  form,
  phone = getContactPhone(),
}: {
  form?: ReactNode;
  /** Overridable for tests; null means no number. */
  phone?: ContactPhone | null;
}) {
  return (
    <section
      id={anchors.contact}
      aria-labelledby="contact-heading"
      data-section="contact"
      className="bg-mist py-16 text-on-mist lg:py-24"
    >
      <Container>
        <div className="grid grid-cols-1 items-start gap-12 lg:grid-cols-12">
          <div className="flex flex-col gap-6 lg:col-span-5" data-reveal>
            <div className="flex flex-col gap-3">
              <Eyebrow bar="deep-navy">{contactCopy.eyebrow}</Eyebrow>
              <SectionHeading id="contact-heading">{contactCopy.heading}</SectionHeading>
              <p className="font-body text-body-md text-pretty text-on-surface-muted">
                {contactCopy.body}
              </p>
            </div>

            <div className="flex items-start gap-3 border border-l-4 border-outline-subtle border-l-forest-green bg-canvas p-5">
              <Icon name="schedule" size={22} className="mt-0.5 shrink-0 text-forest-green" />
              <div className="flex flex-col gap-1">
                <span className="font-headline text-title-md text-balance text-deep-navy">
                  {contactCopy.responseTitle}
                </span>
                <span className="font-body text-body-sm text-on-surface-muted">
                  {contactCopy.responseBody}
                </span>
              </div>
            </div>

            <div className="flex flex-col gap-4 border-t border-outline-subtle pt-2">
              {phone ? (
                <ContactRow icon="call" label={contactCopy.phoneLabel}>
                  <a href={phone.tel} className={contactLinkClasses}>
                    {phone.display}
                  </a>
                </ContactRow>
              ) : null}
              <ContactRow icon="mail" label={contactCopy.emailLabel}>
                <a href={`mailto:${brand.email}`} className={contactLinkClasses}>
                  {brand.email}
                </a>
              </ContactRow>
              <ContactRow icon="public" label={contactCopy.coverageLabel}>
                <span className="font-body text-body-sm text-deep-navy">
                  {contactCopy.coverage}
                </span>
              </ContactRow>
            </div>
          </div>

          {form ? (
            <div className="lg:col-span-7" data-reveal>
              {form}
            </div>
          ) : null}
        </div>
      </Container>
    </section>
  );
}
