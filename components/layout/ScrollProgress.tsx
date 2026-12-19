"use client";

import { useRef } from "react";

import { useScrollProgress } from "@/hooks/useScrollProgress";

/** 3 px navy→gold→forest reading-progress bar (design l. 242–245). Decorative. */
export function ScrollProgress() {
  const barRef = useRef<HTMLDivElement>(null);
  useScrollProgress(barRef);
  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-[60] h-[3px]" aria-hidden="true">
      <div
        ref={barRef}
        data-testid="scroll-progress-bar"
        className="h-full origin-left scale-x-0 bg-gradient-to-r from-deep-navy via-warm-gold to-forest-green"
      />
    </div>
  );
}
