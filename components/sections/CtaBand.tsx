import { BookCallLink } from "@/components/ui/BookCallLink";
import { Container, Eyebrow, SectionHeading } from "@/components/ui/Section";
import { anchors } from "@/config/site";
import { ctaBandCopy } from "@/content/site";

/**
 * Forest CTA band (design l. 827–847, ARD FR-8). The design pointed this button
 * at #contact; like every "Book a call" it now uses the booking link (owner Q17).
 */
export function CtaBand() {
  return (
    <section
      id={anchors.bookCall}
      aria-labelledby="book-call-heading"
      data-section="book-call"
      className="bg-forest-green py-16 text-on-forest-green lg:py-20"
    >
      <Container>
        <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12" data-reveal>
          <div className="flex flex-col gap-4 lg:col-span-8">
            <Eyebrow tone="on-forest-green">{ctaBandCopy.eyebrow}</Eyebrow>
            <SectionHeading id="book-call-heading" tone="on-forest-green">
              {ctaBandCopy.heading}
            </SectionHeading>
          </div>
          <div className="flex lg:col-span-4 lg:justify-end">
            <BookCallLink label={ctaBandCopy.cta} size="lg" focus="light" />
          </div>
        </div>
      </Container>
    </section>
  );
}
