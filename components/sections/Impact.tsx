import { Container, Eyebrow, SectionHeading } from "@/components/ui/Section";
import { anchors } from "@/config/site";
import { impactCopy } from "@/content/site";
import { cn } from "@/lib/cn";

const borderByIndex = [
  "border-t-deep-navy",
  "border-t-warm-gold",
  "border-t-forest-green",
] as const;

/**
 * Impact stats (design l. 768–816, ARD FR-7). Server-rendered with the final
 * values so no-JS and reduced-motion visitors see the real figure; the
 * count-up (with the range fix) is added in Phase 4.
 */
export function Impact() {
  return (
    <section
      id={anchors.impact}
      aria-labelledby="impact-heading"
      data-section="impact"
      className="bg-canvas py-16 text-on-canvas lg:py-20"
    >
      <Container>
        <div className="mb-12 flex max-w-2xl flex-col gap-3" data-reveal>
          <Eyebrow>{impactCopy.eyebrow}</Eyebrow>
          <SectionHeading id="impact-heading">{impactCopy.heading}</SectionHeading>
        </div>

        <div className="grid grid-cols-1 items-stretch gap-6 md:grid-cols-3">
          {impactCopy.stats.map((stat, index) => (
            <div
              key={stat.title}
              data-reveal
              className={cn(
                "trisys-cut-card flex flex-col justify-between gap-4 border border-t-4 border-outline-subtle bg-mist p-8",
                borderByIndex[index],
              )}
            >
              <div className="flex flex-col gap-2">
                <span
                  data-stat
                  className={cn(
                    "font-display text-display-lg-mobile tabular-nums lg:text-display-lg",
                    stat.tone === "forest" ? "text-forest-green" : "text-deep-navy",
                  )}
                >
                  {stat.display}
                </span>
                <h3 className="font-headline text-title-md text-deep-navy">{stat.title}</h3>
                <p className="font-body text-body-sm text-pretty text-on-surface-muted">
                  {stat.body}
                </p>
              </div>
              <span className="border-t border-outline-subtle pt-3 font-label text-label-sm text-on-surface-muted">
                {impactCopy.placeholderNote}
              </span>
            </div>
          ))}
        </div>
      </Container>
    </section>
  );
}
