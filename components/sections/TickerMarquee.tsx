"use client";

import { Pause, Play } from "lucide-react";
import { type ReactNode } from "react";

import { setMotionPaused, useMotionPaused } from "@/hooks/useMotionPaused";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { cn } from "@/lib/cn";
import { focusRing } from "@/lib/styles";

/**
 * Marquee with a pause/play button (owner Q10, WCAG 2.2.2). The button also
 * pauses the hero animations (see useMotionPaused). It is left out when nothing
 * moves: under reduced motion and without JavaScript. It is 44px, slightly
 * taller than the strip, so only the strip itself clips.
 */
export function TickerMarquee({
  children,
  pauseLabel,
  playLabel,
}: {
  children: ReactNode;
  pauseLabel: string;
  playLabel: string;
}) {
  const paused = useMotionPaused();
  const reducedMotion = useReducedMotion();
  const ButtonIcon = paused ? Play : Pause;
  return (
    <div className="relative">
      <div className="overflow-hidden py-2.5">
        <div className="trisys-ticker-track font-label text-label-sm tracking-wider">
          {children}
        </div>
      </div>
      {reducedMotion ? null : (
        <div className="absolute inset-y-0 right-0 flex w-11 items-center bg-deep-navy">
          <button
            type="button"
            aria-label={paused ? playLabel : pauseLabel}
            onClick={() => setMotionPaused(!paused)}
            className={cn(
              "relative z-10 inline-flex size-11 shrink-0 cursor-pointer items-center justify-center text-warm-gold",
              focusRing.gold,
              // Drawn inside the strip: gold would not reach 3:1 on the mist hero.
              "focus-visible:-outline-offset-6",
            )}
          >
            <ButtonIcon aria-hidden="true" focusable="false" size={12} fill="currentColor" />
          </button>
        </div>
      )}
    </div>
  );
}
