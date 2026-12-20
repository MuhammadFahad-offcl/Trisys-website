import type { ReactNode } from "react";

import { cn } from "@/lib/cn";

export interface WorkflowStep {
  number: string;
  title: string;
  body: string;
  badge: string;
  meta: string;
  /** Server-rendered icon; it takes its colour from the text around it. */
  icon: ReactNode;
}

/** One step of the delivery workflow (design l. 596–648). */
export function WorkflowStepCard({
  step,
  active,
  onSelect,
}: {
  step: WorkflowStep;
  active: boolean;
  onSelect: () => void;
}) {
  return (
    <li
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
            active ? "bg-forest-green text-on-forest-green" : "bg-deep-navy-hover text-outline",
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
          onClick={onSelect}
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
          className={cn("font-label text-label-sm", active ? "text-warm-gold" : "text-outline")}
        >
          {step.meta}
        </span>
        <span className={active ? "text-warm-gold" : "text-outline"}>{step.icon}</span>
      </div>
    </li>
  );
}
