"use client";

import { useRef, useState, type FocusEvent, type ReactNode } from "react";

import { useAutoCycle } from "@/hooks/useAutoCycle";
import { useInView } from "@/hooks/useInView";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { cn } from "@/lib/cn";
import { focusRing } from "@/lib/styles";

import { WorkflowStepCard, type WorkflowStep } from "./WorkflowStepCard";

export const WORKFLOW_INTERVAL_MS = 3200;

const PROGRESS_SCALE = ["scale-x-[0.3333]", "scale-x-[0.6667]", "scale-x-100"] as const;

/**
 * Interactive part of the delivery workflow (design l. 1176–1231, ARD FR-5).
 * - Steps advance on a timer while auto-cycle is on and the steps are on screen.
 * - Hovering or focusing the steps holds the timer (WCAG 2.2.2). The toggle sits
 *   outside that area, so switching it on takes effect straight away.
 * - Choosing a step turns auto-cycle off, as in the design.
 * - Auto-cycle starts off under reduced motion.
 */
export function WorkflowStepper({
  intro,
  steps,
  toggleOnLabel,
  toggleOffLabel,
}: {
  intro: ReactNode;
  steps: readonly WorkflowStep[];
  toggleOnLabel: string;
  toggleOffLabel: string;
}) {
  const stepsRef = useRef<HTMLDivElement>(null);
  const inView = useInView(stepsRef);
  const reducedMotion = useReducedMotion();
  // null until the visitor decides; their choice then beats the motion preference.
  const [choice, setChoice] = useState<boolean | null>(null);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);

  const autoCycle = choice ?? !reducedMotion;
  const [activeStep, setActiveStep] = useAutoCycle({
    count: steps.length,
    intervalMs: WORKFLOW_INTERVAL_MS,
    running: autoCycle && inView && !hovered && !focused,
  });

  const selectStep = (index: number) => {
    setChoice(false);
    setActiveStep(index);
  };
  const onBlur = (event: FocusEvent<HTMLDivElement>) => {
    if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false);
  };

  return (
    <>
      <div
        className="mb-12 flex flex-col justify-between gap-4 md:flex-row md:items-end"
        data-reveal
      >
        {intro}
        <button
          type="button"
          aria-pressed={autoCycle}
          onClick={() => setChoice(!autoCycle)}
          className={cn(
            "inline-flex min-h-11 cursor-pointer items-center gap-2 self-start rounded-xs border border-warm-gold/60 bg-deep-navy-hover px-4 py-2 font-label text-label-sm text-warm-gold transition-colors hover:border-warm-gold md:self-auto",
            focusRing.gold,
          )}
        >
          <span
            className={cn("size-2 bg-warm-gold", autoCycle && "trisys-live-indicator")}
            aria-hidden="true"
          />
          <span>{autoCycle ? toggleOnLabel : toggleOffLabel}</span>
        </button>
      </div>

      <div
        ref={stepsRef}
        className="relative"
        data-reveal
        onPointerEnter={() => setHovered(true)}
        onPointerLeave={() => setHovered(false)}
        onFocus={() => setFocused(true)}
        onBlur={onBlur}
      >
        <div
          className="absolute top-8 right-16 left-16 hidden h-0.5 bg-deep-navy-hover lg:block"
          aria-hidden="true"
        >
          <div
            data-workflow-progress
            className={cn(
              "h-full origin-left bg-warm-gold duration-500 ease-out motion-safe:transition-transform",
              PROGRESS_SCALE[activeStep] ?? PROGRESS_SCALE[0],
            )}
          />
        </div>

        <ol className="relative z-10 grid grid-cols-1 gap-6 lg:grid-cols-3">
          {steps.map((step, index) => (
            <WorkflowStepCard
              key={step.number}
              step={step}
              active={index === activeStep}
              onSelect={() => selectStep(index)}
            />
          ))}
        </ol>
      </div>
    </>
  );
}
