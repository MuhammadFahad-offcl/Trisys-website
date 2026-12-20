"use client";

import { useEffect, useState, type RefObject } from "react";

import { useReducedMotion } from "./useReducedMotion";

/** Design l. 1148: 900 ms, ease-out cubic, starting at 25 % visibility (l. 1171). */
export const COUNT_UP_DURATION_MS = 900;
const START_THRESHOLD = 0.25;

const easeOutCubic = (t: number) => 1 - (1 - t) ** 3;

/**
 * Count-up progress, 0 → 1 (eased), run once when the element scrolls into view.
 *
 * Progress is 1 (the final figure) by default: in the server HTML, without
 * JavaScript, under reduced motion, and for elements already on screen when the
 * page hydrates, so a figure somebody is reading never drops back to zero.
 */
export function useCountUp(
  ref: RefObject<Element | null>,
  durationMs: number = COUNT_UP_DURATION_MS,
): number {
  const reducedMotion = useReducedMotion();
  const [progress, setProgress] = useState(1);

  useEffect(() => {
    const element = ref.current;
    if (reducedMotion || !element) return;

    let frame = 0;
    let armed = false;

    const run = () => {
      let start: number | undefined;
      const step = (now: number) => {
        start ??= now;
        const elapsed = Math.min(1, (now - start) / durationMs);
        setProgress(easeOutCubic(elapsed));
        if (elapsed < 1) frame = requestAnimationFrame(step);
      };
      frame = requestAnimationFrame(step);
    };

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries.at(-1);
        if (!entry) return;
        if (armed) {
          if (!entry.isIntersecting) return;
          observer.disconnect();
          run();
        } else if (entry.boundingClientRect.top >= window.innerHeight) {
          armed = true;
          setProgress(0);
        } else {
          observer.disconnect();
        }
      },
      { threshold: START_THRESHOLD },
    );
    observer.observe(element);

    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      setProgress(1);
    };
  }, [ref, durationMs, reducedMotion]);

  return progress;
}
