import { cn } from "./cn";

/**
 * Shared interaction styles. Every colour pair used here is registered in
 * `lib/design/contrast-pairs.ts` and checked by the contrast unit test.
 */

/** Focus ring per background, so the ring always has >= 3:1 against what sits behind it. */
export const focusRing = {
  /** On canvas / mist. */
  navy: "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-deep-navy",
  /** On deep-navy surfaces. */
  gold: "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-warm-gold",
  /** On forest-green surfaces. */
  light: "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-canvas",
  /** Forest-outlined secondary buttons on mist. */
  forest:
    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest-green",
} as const;

export type FocusRing = keyof typeof focusRing;

/** Link inside a paragraph on canvas or mist. */
export const textLinkClasses = cn(
  "text-deep-navy underline hover:text-forest-green",
  focusRing.navy,
);

export type ButtonSize = "sm" | "md" | "lg" | "submit" | "bar";

const buttonSizes: Record<ButtonSize, string> = {
  // Header / drawer (design l. 272, 287)
  sm: "px-5 py-2.5 text-label-md min-h-11",
  // Hero (l. 314)
  md: "px-6 py-3 text-label-lg min-h-11",
  // CTA band (l. 841)
  lg: "px-7 py-4 text-label-lg min-h-11",
  // Inquiry form (l. 955)
  submit: "px-7 py-3.5 text-label-lg min-h-11",
  // Bottom bar on phones, half a screen wide with an icon
  bar: "gap-1.5 px-2 text-label-md min-h-11",
};

/** Primary gold button ("Book a call" / "Send message"). */
export function primaryButtonClasses(
  options: { size?: ButtonSize; focus?: FocusRing; className?: string } = {},
): string {
  const { size = "md", focus = "navy", className } = options;
  return cn(
    "inline-flex items-center justify-center whitespace-nowrap rounded-xs bg-warm-gold font-label text-on-warm-gold",
    "transition-all duration-state-change hover:bg-warm-gold-tint motion-safe:hover:-translate-y-0.5",
    // Disabled/loading (Phase 6 submit): lighter fill, text stays navy (>= 4.5:1).
    "disabled:cursor-not-allowed disabled:bg-warm-gold/60 disabled:hover:bg-warm-gold/60 disabled:hover:translate-y-0",
    buttonSizes[size],
    focusRing[focus],
    className,
  );
}

/** Secondary outlined button (design "See how it works", l. 318). */
export function secondaryButtonClasses(
  options: { size?: ButtonSize; className?: string } = {},
): string {
  const { size = "md", className } = options;
  return cn(
    "inline-flex items-center justify-center whitespace-nowrap rounded-xs border border-forest-green bg-canvas font-label text-forest-green",
    "transition-all duration-state-change hover:bg-forest-green hover:text-on-forest-green motion-safe:hover:-translate-y-0.5",
    buttonSizes[size],
    focusRing.forest,
    className,
  );
}
