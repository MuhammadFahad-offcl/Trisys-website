"use client";

import { useRef, type ReactNode } from "react";

import { usePointerTilt } from "@/hooks/usePointerTilt";
import { cn } from "@/lib/cn";

/** Box that tilts towards the mouse pointer (design l. 1068–1080). */
export function TiltCard({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  usePointerTilt(ref);
  return (
    <div
      ref={ref}
      data-tilt-card
      className={cn("transition-transform duration-300 ease-out", className)}
    >
      {children}
    </div>
  );
}
