"use client";

import { useCallback, useLayoutEffect, useRef, type RefObject } from "react";

import { createTurnstileWidget, type TurnstileWidget } from "@/lib/turnstile-widget";

/** The form's downloads start only once it is this close to the screen. */
const PREPARE_MARGIN = "600px";

/**
 * Runs a Turnstile widget inside `container`. Returns a function that gets a token from it.
 * `onNear` (a stable function) runs when the widget starts, as the form nears the screen.
 */
export function useTurnstile(
  container: RefObject<HTMLElement | null>,
  sitekey: string | undefined,
  onNear: () => void,
): () => Promise<string | undefined> {
  const widget = useRef<TurnstileWidget | null>(null);

  // A layout effect, because its clean-up runs while the container is still in the page.
  // Removing the widget later makes Cloudflare warn in the console.
  useLayoutEffect(() => {
    const element = container.current;
    if (!element) return;
    const created = createTurnstileWidget(element, sitekey);
    widget.current = created;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        observer.disconnect();
        created.prepare();
        onNear();
      },
      { rootMargin: PREPARE_MARGIN },
    );
    observer.observe(element);
    return () => {
      observer.disconnect();
      created.destroy();
      widget.current = null;
    };
  }, [container, sitekey, onNear]);

  return useCallback(async () => widget.current?.getToken(), []);
}
