import { Icon } from "@/components/ui/icons";
import { caseStudiesCopy, type Pillar } from "@/content/site";
import { cn } from "@/lib/cn";
import { focusRing } from "@/lib/styles";

const pillarStyle: Record<Pillar, { border: string; tag: string }> = {
  Systems: {
    border: "border-t-deep-navy",
    tag: "border border-outline-subtle bg-mist text-deep-navy",
  },
  Innovation: { border: "border-t-warm-gold", tag: "bg-warm-gold-tint text-deep-navy" },
  Delivery: { border: "border-t-forest-green", tag: "bg-forest-green-tint text-forest-green" },
};

export interface CaseStudy {
  pillar: Pillar;
  outcome: string;
  title: string;
  body: string;
  stack: string;
  build: string;
  /** Case-study page. Without one the card is labelled as an example instead (owner Q3/Q4). */
  href?: string;
}

/** One case-study card (design l. 684–755). */
export function CaseStudyCard({ card }: { card: CaseStudy }) {
  const style = pillarStyle[card.pillar];
  return (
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
        <p className="font-body text-body-md text-pretty text-on-surface-muted">{card.body}</p>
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
  );
}
