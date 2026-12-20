"use client";

import { useReveal } from "@/hooks/useReveal";

/** Activates scroll reveal for the page's `[data-reveal]` elements. Render once per page. */
export function ScrollReveal() {
  useReveal();
  return null;
}
