"use client";

import { useEffect, useState } from "react";

export interface AutoCycleOptions {
  /** Number of items to step through. */
  count: number;
  intervalMs: number;
  /** The timer exists only while this is true. Pausing keeps the current index. */
  running: boolean;
}

/** Steps an index 0 → count - 1 → 0 on a timer; the setter selects an item directly. */
export function useAutoCycle({
  count,
  intervalMs,
  running,
}: AutoCycleOptions): [index: number, setIndex: (index: number) => void] {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (!running || count < 2) return;
    const timer = setInterval(() => setIndex((current) => (current + 1) % count), intervalMs);
    return () => clearInterval(timer);
  }, [running, count, intervalMs]);

  return [index, setIndex];
}
