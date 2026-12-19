import { Icon } from "@/components/ui/icons";
import { Container, Eyebrow, SectionHeading } from "@/components/ui/Section";
import { anchors } from "@/config/site";
import { caseStudiesCopy, type Pillar } from "@/content/site";
import { cn } from "@/lib/cn";
import { focusRing } from "@/lib/styles";

export type CaseFilter = "all" | Pillar;

const FILTERS: ReadonlyArray<{ value: CaseFilter; label: string }> = [
  { value: "all", label: caseStudiesCopy.filterAll },
  { value: "Systems", label: "Systems" },
  { value: "Innovation", label: "Innovation" },
  { value: "Delivery", label: "Delivery" },
];

const pillarStyle: Record<Pillar, { border: string; tag: string }> = {
  Systems: {
    border: "border-t-deep-navy",
    tag: "border border-outline-subtle bg-mist text-deep-navy",
  },
  Innovation: { border: "border-t-warm-gold", tag: "bg-warm-gold-tint text-deep-navy" },
  Delivery: { border: "border-t-forest-green", tag: "bg-forest-green-tint text-forest-green" },
};

export interface CaseStudiesViewProps {
  filter: CaseFilter;
  onFilterChange?: (filter: CaseFilter) => void;
}

/**
 * Case studies (design l. 661–757, ARD FR-6). Rendered only when
 * FEATURE_CASE_STUDIES is on (owner Q3). Filter buttons use aria-pressed in a
 * labelled group instead of the design's half-built tablist (ARD §8.2).
 */
export function CaseStudiesView({ filter, onFilterChange }: CaseStudiesViewProps) {
  return (
    <section
      id={anchors.outcomes}
      aria-labelledby="outcomes-heading"
      data-section="outcomes"
      className="bg-mist py-16 text-on-mist lg:py-20"
    >
      <Container>
        <div
          className="mb-10 flex flex-col justify-between gap-6 lg:flex-row lg:items-end"
          data-reveal
        >
          <div className="flex max-w-2xl flex-col gap-3">
            <Eyebrow bar="forest-green" tone="forest-green">
              {caseStudiesCopy.eyebrow}
            </Eyebrow>
            <SectionHeading id="outcomes-heading">{caseStudiesCopy.heading}</SectionHeading>
          </div>

          <div
            role="group"
            aria-label={caseStudiesCopy.filterLabel}
            className="flex flex-wrap items-center gap-2"
          >
            {FILTERS.map(({ value, label }) => {
              const pressed = value === filter;
              return (
                <button
                  key={value}
                  type="button"
                  aria-pressed={pressed}
                  onClick={onFilterChange ? () => onFilterChange(value) : undefined}
                  className={cn(
                    "min-h-11 cursor-pointer rounded-xs px-4 py-2 font-label text-label-sm transition-colors duration-state-change",
                    pressed
                      ? "bg-deep-navy text-on-deep-navy"
                      : "border border-outline-subtle bg-canvas text-deep-navy hover:border-deep-navy",
                    focusRing.navy,
                  )}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>

        <ul className="grid grid-cols-1 items-stretch gap-6 md:grid-cols-3">
          {caseStudiesCopy.cards.map((card) => {
            const style = pillarStyle[card.pillar];
            const visible = filter === "all" || filter === card.pillar;
            return (
              <li key={card.title} hidden={!visible} data-pillar={card.pillar} className="flex">
                <article
                  data-reveal
                  className={cn(
                    "trisys-cut-card flex h-full w-full flex-col justify-between gap-6 border border-t-4 border-outline-subtle bg-canvas p-7 text-on-canvas transition-all duration-surface-enter hover:border-deep-navy motion-safe:hover:-translate-y-1.5",
                    style.border,
                  )}
                >
                  <div className="flex flex-col gap-4">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={cn(
                          "inline-flex rounded-xs px-2.5 py-0.5 font-label text-label-sm",
                          style.tag,
                        )}
                      >
                        {card.pillar}
                      </span>
                      <span className="inline-flex rounded-xs bg-forest-green-tint px-2 py-0.5 font-label text-label-sm text-forest-green">
                        {card.outcome}
                      </span>
                    </div>
                    <h3 className="font-headline text-title-lg text-deep-navy">{card.title}</h3>
                    <p className="font-body text-body-md text-pretty text-on-surface-muted">
                      {card.body}
                    </p>
                    <div className="border-t border-outline-subtle pt-3">
                      <span className="mb-1 block font-label text-label-sm text-on-surface-muted">
                        {caseStudiesCopy.stackLabel}
                      </span>
                      <span className="font-body text-body-sm text-deep-navy">{card.stack}</span>
                    </div>
                  </div>
                  <footer className="flex items-center justify-between border-t border-outline-subtle pt-4">
                    {card.href ? (
                      <a
                        href={card.href}
                        className={cn(
                          "inline-flex items-center gap-1.5 font-label text-label-md text-deep-navy transition-colors duration-state-change hover:text-forest-green",
                          focusRing.navy,
                        )}
                      >
                        {caseStudiesCopy.readMore}
                        <Icon name="arrow_forward" size={16} />
                      </a>
                    ) : (
                      // Owner Q3/Q4: no case-study page yet, so label it instead of linking.
                      <span className="font-label text-label-sm text-on-surface-muted">
                        {caseStudiesCopy.exampleLabel}
                      </span>
                    )}
                    <span className="font-label text-label-sm text-on-surface-muted tabular-nums">
                      {card.build}
                    </span>
                  </footer>
                </article>
              </li>
            );
          })}
        </ul>
      </Container>
    </section>
  );
}

/** Phase 3: initial state ("All"). Phase 4 adds the filter behaviour. */
export function CaseStudies() {
  return <CaseStudiesView filter="all" />;
}
