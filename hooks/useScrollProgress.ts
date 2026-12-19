"use client";

import { useEffect, type RefObject } from "react";

/** Scroll position as a 0–1 fraction of the scrollable distance. */
export function computeScrollProgress(
  scrollY: number,
  scrollHeight: number,
  viewportHeight: number,
): number {
  const scrollable = scrollHeight - viewportHeight;
  if (scrollable <= 0) return 0;
  return Math.min(1, Math.max(0, scrollY / scrollable));
}

/** The header gains its shadow once the page has scrolled this far (design l. 1064). */
export const HEADER_SHADOW_OFFSET = 8;

/**
 * Drives the scroll progress bar and the header shadow without re-rendering:
 * a passive scroll listener schedules at most one update per animation frame,
 * which sets `transform: scaleX()` on the bar (compositor-only, ARD §8.1) and
 * `data-scrolled` on <html>.
 */
export function useScrollProgress(barRef: RefObject<HTMLElement | null>): void {
  useEffect(() => {
    const root = document.documentElement;
    let frame = 0;

    const update = () => {
      frame = 0;
      const progress = computeScrollProgress(window.scrollY, root.scrollHeight, window.innerHeight);
      if (barRef.current) barRef.current.style.transform = `scaleX(${progress})`;
      root.dataset.scrolled = String(window.scrollY > HEADER_SHADOW_OFFSET);
    };

    const onScroll = () => {
      if (frame === 0) frame = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame !== 0) window.cancelAnimationFrame(frame);
      delete root.dataset.scrolled;
    };
  }, [barRef]);
}
