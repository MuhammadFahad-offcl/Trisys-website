"use client";

import { useSyncExternalStore } from "react";

/**
 * Page-wide pause for decorative motion (WCAG 2.2.2). The state lives in a
 * `data-motion="paused"` attribute on <html>, so the same switch reaches the CSS
 * animations of server-rendered markup (globals.css) and, through this hook, timers.
 */
const listeners = new Set<() => void>();

function subscribe(onChange: () => void): () => void {
  listeners.add(onChange);
  return () => listeners.delete(onChange);
}

const getSnapshot = () => document.documentElement.dataset.motion === "paused";
const getServerSnapshot = () => false;

export function setMotionPaused(paused: boolean): void {
  if (paused) document.documentElement.dataset.motion = "paused";
  else delete document.documentElement.dataset.motion;
  listeners.forEach((listener) => listener());
}

/** True after the visitor has paused the page's decorative motion. */
export function useMotionPaused(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
