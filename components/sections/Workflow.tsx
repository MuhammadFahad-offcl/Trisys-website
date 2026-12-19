import { Icon } from "@/components/ui/icons";
import { Container, Eyebrow, SectionHeading } from "@/components/ui/Section";
import { anchors } from "@/config/site";
import { workflowCopy } from "@/content/site";
import { cn } from "@/lib/cn";
import { focusRing } from "@/lib/styles";

const PROGRESS_SCALE = ["scale-x-[0.3333]", "scale-x-[0.6667]", "scale-x-100"] as const;

export interface WorkflowViewProps {
  /** 0-based index of the selected step. */
  activeStep: number;
  autoCycle: boolean;
  onSelectStep?: (index: number) => void;
  onToggleAutoCycle?: () => void;
}

/**
 * Delivery workflow (design l. 568–650, ARD FR-5). Presentational: Phase 3
 * renders it in the design's initial state; Phase 4 wraps it with the
 * auto-cycle, selection and pause-on-hover/focus behaviour.
 */
export function WorkflowView({
  activeStep,
  autoCycle,
  onSelectStep,
  onToggleAutoCycle,
}: WorkflowViewProps) {
  return (
    <section
      id={anchors.workflow}
      aria-labelledby="workflow-heading"
      data-section="workflow"
      className="bg-deep-navy py-16 text-on-deep-navy lg:py-20"
    >
      <Container>
        <div
          className="mb-12 flex flex-col justify-between gap-4 md:flex-row md:items-end"
          data-reveal
        >
          <div className="flex max-w-2xl flex-col gap-3">
            <Eyebrow tone="warm-gold">{workflowCopy.eyebrow}</Eyebrow>
            <SectionHeading id="workflow-heading" tone="on-deep-navy">
              {workflowCopy.heading}
            </SectionHeading>
            <p className="font-body text-body-md text-pretty text-outline">{workflowCopy.body}</p>
          </div>
          <button
            type="button"
            aria-pressed={autoCycle}
            onClick={onToggleAutoCycle}
            className={cn(
              "inline-flex min-h-11 cursor-pointer items-center gap-2 self-start rounded-xs border border-warm-gold/60 bg-deep-navy-hover px-4 py-2 font-label text-label-sm text-warm-gold transition-colors hover:border-warm-gold md:self-auto",
              focusRing.gold,
            )}
          >
            <span
              className={cn("size-2 bg-warm-gold", autoCycle && "trisys-live-indicator")}
              aria-hidden="true"
            />
            <span>{autoCycle ? workflowCopy.toggleOn : workflowCopy.toggleOff}</span>
          </button>
        </div>

        <div className="relative" data-reveal>
          <div
            className="absolute top-8 right-16 left-16 hidden h-0.5 bg-deep-navy-hover lg:block"
            aria-hidden="true"
          >
            <div
              data-workflow-progress
              className={cn(
                "h-full origin-left bg-warm-gold transition-transform duration-500 ease-out",
                PROGRESS_SCALE[activeStep] ?? PROGRESS_SCALE[0],
              )}
            />
          </div>

          <ol className="relative z-10 grid grid-cols-1 gap-6 lg:grid-cols-3">
            {workflowCopy.steps.map((step, index) => {
              const active = index === activeStep;
              return (
                <li
                  key={step.number}
                  className={cn(
                    // Whole card is clickable via the title button stretched over it;
                    // the focus ring is drawn on the card (has-focus-visible).
                    "relative flex cursor-pointer flex-col gap-4 border p-7 transition-all duration-state-change",
                    "has-[button:focus-visible]:outline-2 has-[button:focus-visible]:outline-offset-2 has-[button:focus-visible]:outline-warm-gold",
                    active
                      ? "border-warm-gold bg-deep-navy-hover"
                      : "border-outline/30 bg-deep-navy hover:border-warm-gold",
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={cn(
                        "inline-flex size-8 items-center justify-center font-headline text-label-md tabular-nums",
                        active
                          ? "bg-warm-gold text-on-warm-gold"
                          : "border border-outline/40 bg-deep-navy-hover text-on-deep-navy",
                      )}
                      aria-hidden="true"
                    >
                      {step.number}
                    </span>
                    <span
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded-xs px-2.5 py-0.5 font-label text-label-sm",
                        active
                          ? "bg-forest-green text-on-forest-green"
                          : "bg-deep-navy-hover text-outline",
                      )}
                    >
                      {active ? (
                        <span
                          className="trisys-live-indicator size-1.5 bg-on-forest-green"
                          aria-hidden="true"
                        />
                      ) : null}
                      {step.badge}
                    </span>
                  </div>
                  <h3 className="font-headline text-title-lg text-on-deep-navy">
                    <button
                      type="button"
                      aria-current={active ? "step" : undefined}
                      onClick={onSelectStep ? () => onSelectStep(index) : undefined}
                      className="cursor-pointer text-left after:absolute after:inset-0 after:content-[''] focus-visible:outline-none"
                    >
                      {step.title}
                    </button>
                  </h3>
                  <p className="font-body text-body-md text-pretty text-outline">{step.body}</p>
                  <div
                    className={cn(
                      "mt-auto flex items-center justify-between border-t pt-3",
                      active ? "border-deep-navy" : "border-deep-navy-hover",
                    )}
                  >
                    <span
                      className={cn(
                        "font-label text-label-sm",
                        active ? "text-warm-gold" : "text-outline",
                      )}
                    >
                      {step.meta}
                    </span>
                    <Icon
                      name={step.icon === "verified" ? "verified" : "arrow_forward"}
                      size={18}
                      className={active ? "text-warm-gold" : "text-outline"}
                    />
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      </Container>
    </section>
  );
}

/** Phase 3: the design's initial state (step 1 active, auto-cycle on). */
export function Workflow() {
  return <WorkflowView activeStep={0} autoCycle />;
}
