import { BookCallLink } from "@/components/ui/BookCallLink";
import { Container } from "@/components/ui/Section";
import { anchors, homeAnchor } from "@/config/site";
import { heroCopy } from "@/content/site";
import { secondaryButtonClasses } from "@/lib/styles";

import { HeroSystemDiagram } from "./HeroSystemDiagram";

/** Hero (design l. 292–414, ARD FR-2). One dominant CTA, one secondary (audit item 20). */
export function Hero() {
  return (
    <section
      aria-labelledby="hero-heading"
      data-section="hero"
      className="relative overflow-hidden bg-mist pt-14 pb-16 text-on-mist lg:pt-20 lg:pb-24"
    >
      <Container className="relative z-10">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
          <div className="flex flex-col gap-6 lg:col-span-7">
            <div>
              {/* Static label: role="status" removed (ARD §8.2). */}
              <p className="inline-flex items-center gap-2 rounded-xs border border-forest-green bg-forest-green-tint px-3 py-1 text-forest-green">
                <span
                  className="trisys-live-indicator size-1.5 bg-forest-green"
                  aria-hidden="true"
                />
                <span className="font-label text-label-sm">{heroCopy.badge}</span>
              </p>
            </div>

            <h1
              id="hero-heading"
              className="font-display text-display-lg-mobile text-balance text-deep-navy lg:text-display-lg"
            >
              {heroCopy.heading}
            </h1>

            <p className="max-w-prose font-body text-body-lg text-pretty text-on-surface-muted">
              {heroCopy.body}
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <BookCallLink label={heroCopy.primaryCta} size="md" className="w-full sm:w-auto" />
              <a
                href={homeAnchor(anchors.workflow)}
                className={secondaryButtonClasses({ size: "md", className: "w-full sm:w-auto" })}
              >
                <span>{heroCopy.secondaryCta}</span>
              </a>
            </div>

            <dl className="mt-2 grid grid-cols-1 gap-4 border-t border-outline-subtle pt-6 sm:grid-cols-3 sm:gap-6">
              {heroCopy.stats.map((stat) => (
                // Phones: figure and label side by side. Wider: the figure above its label.
                <div
                  key={stat.label}
                  className="flex flex-row-reverse items-baseline justify-end gap-4 sm:flex-col-reverse sm:gap-0"
                >
                  <dt className="font-body text-body-sm text-on-surface-muted">{stat.label}</dt>
                  <dd className="w-24 shrink-0 font-headline text-headline-md whitespace-nowrap text-deep-navy tabular-nums sm:w-auto">
                    {stat.value}
                  </dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="flex items-center justify-center lg:col-span-5">
            <HeroSystemDiagram />
          </div>
        </div>
      </Container>
    </section>
  );
}
