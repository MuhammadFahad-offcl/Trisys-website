"use client";

import { useEffect, type RefObject } from "react";

import { useReducedMotion } from "./useReducedMotion";

/** Design l. 1076: up to 3 degrees on each axis. */
export const MAX_TILT_DEGREES = 3;

/** Rotation for a pointer at (x, y), each a 0–1 fraction of the card's size. */
export function tiltTransform(x: number, y: number): string {
  const rotateY = ((x - 0.5) * 2 * MAX_TILT_DEGREES).toFixed(2);
  const rotateX = ((0.5 - y) * 2 * MAX_TILT_DEGREES).toFixed(2);
  return `perspective(900px) rotateY(${rotateY}deg) rotateX(${rotateX}deg)`;
}

/**
 * Tilts the element towards a mouse pointer. Off under reduced motion and for
 * touch or pen. It only works while the pointer is over the element, so nothing
 * runs when the element is off screen (ARD §8.1).
 */
export function usePointerTilt(ref: RefObject<HTMLElement | null>): void {
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    const element = ref.current;
    if (reducedMotion || !element) return;

    let frame = 0;
    let pointer = { x: 0, y: 0 };

    const update = () => {
      frame = 0;
      const rect = element.getBoundingClientRect();
      element.style.transform = tiltTransform(
        (pointer.x - rect.left) / rect.width,
        (pointer.y - rect.top) / rect.height,
      );
    };
    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      pointer = { x: event.clientX, y: event.clientY };
      if (frame === 0) frame = requestAnimationFrame(update);
    };
    const reset = () => {
      cancelAnimationFrame(frame);
      frame = 0;
      element.style.transform = "";
    };

    element.addEventListener("pointermove", onMove);
    element.addEventListener("pointerleave", reset);
    return () => {
      element.removeEventListener("pointermove", onMove);
      element.removeEventListener("pointerleave", reset);
      reset();
    };
  }, [ref, reducedMotion]);
}
