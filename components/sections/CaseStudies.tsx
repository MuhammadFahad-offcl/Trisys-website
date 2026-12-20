import { Container, Eyebrow, SectionHeading } from "@/components/ui/Section";
import { anchors } from "@/config/site";
import { caseStudiesCopy, type Pillar } from "@/content/site";
import { ALL_CASES } from "@/lib/case-filter";

import { CaseStudyCard, type CaseStudy } from "./CaseStudyCard";
import { CaseStudyFilter, type CaseFilterOption } from "./CaseStudyFilter";

const PILLARS: readonly Pillar[] = ["Systems", "Innovation", "Delivery"];

function filterOptions(cards: readonly CaseStudy[]): CaseFilterOption[] {
  const option = (value: string, label: string, count: number): CaseFilterOption => ({
    value,
    label,
    status: caseStudiesCopy.filterStatus(count),
  });
  return [
    option(ALL_CASES, caseStudiesCopy.filterAll, cards.length),
    ...PILLARS.map((pillar) =>
      option(pillar, pillar, cards.filter((card) => card.pillar === pillar).length),
    ),
  ];
}

/**
 * Case studies (design l. 661–757, ARD FR-6). Rendered only when
 * FEATURE_CASE_STUDIES is on (owner Q3). Cards render on the server; only the
 * filter is interactive.
 */
export function CaseStudies({ cards = caseStudiesCopy.cards }: { cards?: readonly CaseStudy[] }) {
  return (
    <section
      id={anchors.outcomes}
      aria-labelledby="outcomes-heading"
      data-section="outcomes"
      className="bg-mist py-16 text-on-mist lg:py-20"
    >
      <Container>
        <CaseStudyFilter
          groupLabel={caseStudiesCopy.filterLabel}
          options={filterOptions(cards)}
          cards={cards.map((card) => ({
            id: card.title,
            category: card.pillar,
            content: <CaseStudyCard card={card} />,
          }))}
          intro={
            <div className="flex max-w-2xl flex-col gap-3">
              <Eyebrow bar="forest-green" tone="forest-green">
                {caseStudiesCopy.eyebrow}
              </Eyebrow>
              <SectionHeading id="outcomes-heading">{caseStudiesCopy.heading}</SectionHeading>
            </div>
          }
        />
      </Container>
    </section>
  );
}
