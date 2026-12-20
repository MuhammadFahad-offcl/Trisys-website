/**
 * Conversion events (audit item 19). Names only: never add a visitor's details to an
 * event. They must match the goals set up in the provider's dashboard.
 */
export type AnalyticsEvent = "Book a call" | "Inquiry submitted";

/** To change provider, implement this and pick it in components/consent/Analytics.tsx. */
export interface AnalyticsService {
  /** Loads the provider's script, which counts the page view. */
  start: () => void;
  track: (event: AnalyticsEvent) => void;
}

let active: AnalyticsService | undefined;

export function startAnalytics(service: AnalyticsService): void {
  active = service;
  service.start();
}

/** Does nothing while analytics is off or the visitor has not agreed to it. */
export function trackEvent(event: AnalyticsEvent): void {
  active?.track(event);
}

/** Test helper. */
export function resetAnalytics(): void {
  active = undefined;
}
