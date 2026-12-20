"use client";

import { useRef } from "react";

import { useAutoCycle } from "@/hooks/useAutoCycle";
import { useInView } from "@/hooks/useInView";
import { useMotionPaused } from "@/hooks/useMotionPaused";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { cn } from "@/lib/cn";

export const TELEMETRY_INTERVAL_MS = 2800;

/**
 * Cycling telemetry text (design l. 1082–1095). Decorative, so not a live region.
 * All messages share one grid cell: the box is always as large as the largest
 * one, and changing the text never shifts the layout.
 */
export function HeroTelemetry({ messages }: { messages: readonly string[] }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref);
  const reducedMotion = useReducedMotion();
  const paused = useMotionPaused();
  const [active] = useAutoCycle({
    count: messages.length,
    intervalMs: TELEMETRY_INTERVAL_MS,
    running: inView && !reducedMotion && !paused,
  });
  return (
    <span ref={ref} data-telemetry className="grid tabular-nums">
      {messages.map((message, index) => (
        <span
          key={message}
          className={cn("col-start-1 row-start-1", index !== active && "invisible")}
        >
          {message}
        </span>
      ))}
    </span>
  );
}
