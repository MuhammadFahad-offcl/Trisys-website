"use client";

import { useEffect, useEffectEvent, useState } from "react";

import { useReducedMotion } from "@/hooks/useReducedMotion";

import { DocumentBody } from "./DocumentBody";

const TICK_MS = 30;
const TICKS = 60;

/**
 * Text that appears as if it were being written, in about two seconds. Give it a new `key`
 * for new text. With reduced motion the whole text is there at once.
 */
export function StreamedDocument({
  text,
  animate,
  onDone,
  level,
}: {
  text: string;
  animate: boolean;
  onDone?: () => void;
  /** Heading level of the headings in the text. */
  level?: 2 | 3;
}) {
  const reducedMotion = useReducedMotion();
  const [length, setLength] = useState(0);
  const finish = useEffectEvent(() => onDone?.());

  useEffect(() => {
    if (!animate) return;
    if (reducedMotion) {
      finish();
      return;
    }
    let position = 0;
    const step = Math.max(4, Math.ceil(text.length / TICKS));
    const timer = setInterval(() => {
      position += step;
      setLength(position);
      if (position >= text.length) {
        clearInterval(timer);
        finish();
      }
    }, TICK_MS);
    return () => clearInterval(timer);
  }, [animate, reducedMotion, text]);

  const writing = animate && !reducedMotion && length < text.length;
  return (
    <div aria-busy={writing} className={writing ? "learn-writing" : undefined}>
      <DocumentBody text={writing ? text.slice(0, length) : text} level={level} />
    </div>
  );
}
