"use client";

import { useEffect, useState, type RefObject } from "react";

/** True while any part of the element is on screen. Used to rest timers nobody can see. */
export function useInView(ref: RefObject<Element | null>): boolean {
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new IntersectionObserver((entries) => {
      // Entries are queued oldest first, so the last one is the current state.
      setInView(entries.at(-1)?.isIntersecting ?? false);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref]);

  return inView;
}
