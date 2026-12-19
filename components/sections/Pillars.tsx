import { Icon, type IconName } from "@/components/ui/icons";
import { Container, Eyebrow, SectionHeading } from "@/components/ui/Section";
import { anchors } from "@/config/site";
import { pillarsCopy, type Pillar } from "@/content/site";
import { cn } from "@/lib/cn";

/** Per-pillar accents (design l. 466, 496, 526). */
const pillarStyle: Record<
  Pillar,
  { border: string; bullet: string; icon: IconName; iconColor: string; footer: string }
> = {
  Systems: {
    border: "border-t-deep-navy",
    bullet: "bg-deep-navy",
    icon: "hub",
    iconColor: "text-deep-navy",
    footer: "text-on-surface-muted",
  },
  Innovation: {
    border: "border-t-warm-gold",
    bullet: "bg-warm-gold",
    icon: "psychology",
    iconColor: "text-deep-navy",
    footer: "text-on-surface-muted",
  },
  Delivery: {
    border: "border-t-forest-green",
    bullet: "bg-forest-green",
    icon: "verified",
    iconColor: "text-forest-green",
    footer: "text-forest-green",
  },
};

/** Three pillars (design l. 449–557, ARD FR-4). */
export function Pillars() {
  return (
    <section
      id={anchors.pillars}
      aria-labelledby="pillars-heading"
      data-section="pillars"
      className="bg-canvas py-16 text-on-canvas lg:py-20"
    >
      <Container>
        <div className="mb-12 flex max-w-2xl flex-col gap-3" data-reveal>
          <Eyebrow>{pillarsCopy.eyebrow}</Eyebrow>
          <SectionHeading id="pillars-heading">{pillarsCopy.heading}</SectionHeading>
          <p className="font-body text-body-md text-pretty text-on-surface-muted">
            {pillarsCopy.body}
          </p>
        </div>

        <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-3">
          {pillarsCopy.cards.map((card) => {
            const style = pillarStyle[card.pillar];
            return (
              <article
                key={card.pillar}
                data-reveal
                className={cn(
                  "trisys-cut-card flex h-full flex-col justify-between gap-6 border border-t-4 border-outline-subtle bg-mist p-8 text-on-mist transition-transform duration-surface-enter motion-safe:hover:-translate-y-1.5",
                  style.border,
                )}
              >
                <div className="flex flex-col gap-4">
                  <header className="flex items-center justify-between gap-2">
                    <h3 className="font-headline text-headline-md text-deep-navy">{card.pillar}</h3>
                    <Icon name={style.icon} size={24} className={style.iconColor} />
                  </header>
                  <p className="font-body text-body-md text-pretty text-on-surface-muted">
                    {card.body}
                  </p>
                  <ul className="flex flex-col gap-2 border-t border-outline-subtle pt-2">
                    {card.bullets.map((bullet) => (
                      <li
                        key={bullet}
                        className="flex items-center gap-2 font-body text-body-sm text-deep-navy"
                      >
                        <span
                          className={cn("size-1.5 shrink-0", style.bullet)}
                          aria-hidden="true"
                        />
                        {bullet}
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="flex items-center justify-between border-t border-outline-subtle pt-4">
                  <span className={cn("font-label text-label-sm", style.footer)}>
                    {card.footerLabel}
                  </span>
                  <span
                    className={cn(
                      "font-label text-label-sm",
                      card.pillar === "Delivery" ? "text-forest-green" : "text-deep-navy",
                    )}
                  >
                    {card.number}
                  </span>
                </div>
              </article>
            );
          })}
        </div>
      </Container>
    </section>
  );
}
