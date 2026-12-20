"use client";

import { useRef } from "react";

import { useCountUp } from "@/hooks/useCountUp";
import { formatStat, type StatValue } from "@/lib/format-stat";

/**
 * Figure that counts up when scrolled into view (design l. 1137–1174). Assistive
 * tech always gets the final figure; only the hidden-from-AT copy animates.
 */
export function StatCounter({
  value,
  display,
  className,
}: {
  value: StatValue;
  display: string;
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const progress = useCountUp(ref);
  return (
    <span ref={ref} className={className}>
      <span className="sr-only">{display}</span>
      <span data-stat aria-hidden="true">
        {progress === 1 ? display : formatStat(value, progress)}
      </span>
    </span>
  );
}
