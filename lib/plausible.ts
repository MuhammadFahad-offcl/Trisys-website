import type { AnalyticsService } from "./analytics";

/** Plausible in the browser: https://plausible.io/docs/plausible-script */

export const PLAUSIBLE_ORIGIN = "https://plausible.io";

interface PlausibleFunction {
  (event: string): void;
  /** Calls made before the script has loaded; the script replays them. */
  q?: unknown[][];
  /** Options for the script. It starts by itself when it finds them. */
  o?: Record<string, unknown>;
}

declare global {
  interface Window {
    plausible?: PlausibleFunction;
  }
}

export function createPlausible(scriptId: string): AnalyticsService {
  return {
    start: () => {
      const queue: PlausibleFunction = (...call) => void (queue.q ??= []).push(call);
      queue.o = {};
      window.plausible = queue;
      const script = document.createElement("script");
      script.src = `${PLAUSIBLE_ORIGIN}/js/${scriptId}.js`;
      script.async = true;
      document.head.append(script);
    },
    track: (event) => window.plausible?.(event),
  };
}
