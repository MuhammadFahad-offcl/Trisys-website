"use client";

import { useEffect, useRef } from "react";

import { useConsent } from "@/hooks/useConsent";
import { startAnalytics, trackEvent } from "@/lib/analytics";
import { createPlausible } from "@/lib/plausible";
import type { AnalyticsConfig } from "@/lib/public-env";

/**
 * Starts analytics: at once when no consent is needed (cookieless, banner off), otherwise
 * only after the visitor accepts. Also reports clicks on every "Book a call" button.
 */
export function Analytics({
  config,
  consentRequired,
}: {
  config: AnalyticsConfig;
  consentRequired: boolean;
}) {
  return consentRequired ? <WithConsent id={config.id} /> : <Running id={config.id} />;
}

function WithConsent({ id }: { id: string }) {
  const { choice } = useConsent();
  const wasGranted = useRef(false);
  useEffect(() => {
    // A loaded script cannot be unloaded, so withdrawing consent starts the page afresh.
    if (wasGranted.current && choice === "denied") window.location.reload();
    wasGranted.current = choice === "granted";
  }, [choice]);
  return choice === "granted" ? <Running id={id} /> : null;
}

function Running({ id }: { id: string }) {
  const started = useRef(false);
  useEffect(() => {
    // Effects run twice in development; the page view must be counted once.
    if (!started.current) startAnalytics(createPlausible(id));
    started.current = true;

    const onClick = ({ target }: MouseEvent) => {
      if (target instanceof Element && target.closest('[data-cta="book-call"]')) {
        trackEvent("Book a call");
      }
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, [id]);
  return null;
}
