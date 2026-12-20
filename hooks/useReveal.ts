"use client";

import { useEffect } from "react";

import { useReducedMotion } from "./useReducedMotion";

/** Design l. 1126–1132: revealed at 12 % visibility, 70 ms apart within a batch. */
export const REVEAL_THRESHOLD = 0.12;
export const REVEAL_STAGGER_MS = 70;

/**
 * Scroll reveal for every `[data-reveal]` element on the page (styles: globals.css).
 *
 * The server HTML carries no hidden state, so content is visible if JavaScript
 * never runs. After hydration, elements that are still below the viewport are
 * marked `pending` (hidden) and become `shown` as they scroll in. Anything
 * already on or above the screen is left alone, so nothing visible disappears.
 *
 * The state lives in its own attribute, which React never renders and so never
 * overwrites. That keeps the sections Server Components with no wrapper elements.
 */
export function useReveal(): void {
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    if (reducedMotion) return;

    const elements = document.querySelectorAll<HTMLElement>("[data-reveal]");
    const timers = new Set<ReturnType<typeof setTimeout>>();

    const observer = new IntersectionObserver(
      (entries) => {
        let batchIndex = 0;
        for (const { target, isIntersecting, boundingClientRect } of entries) {
          const element = target as HTMLElement;
          const pending = element.dataset.revealState === "pending";
          if (pending && isIntersecting) {
            observer.unobserve(element);
            const timer = setTimeout(() => {
              timers.delete(timer);
              element.dataset.revealState = "shown";
            }, batchIndex * REVEAL_STAGGER_MS);
            timers.add(timer);
            batchIndex += 1;
          } else if (!pending && boundingClientRect.top >= window.innerHeight) {
            element.dataset.revealState = "pending";
          } else if (!pending) {
            observer.unobserve(element);
          }
        }
      },
      { threshold: REVEAL_THRESHOLD },
    );
    elements.forEach((element) => observer.observe(element));

    return () => {
      observer.disconnect();
      timers.forEach(clearTimeout);
      // Never leave content hidden once nothing is left to reveal it.
      elements.forEach((element) => delete element.dataset.revealState);
    };
  }, [reducedMotion]);
}
