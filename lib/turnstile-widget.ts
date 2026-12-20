/**
 * Cloudflare Turnstile in the browser (ARD §5).
 * https://developers.cloudflare.com/turnstile/get-started/client-side-rendering/
 */

const SCRIPT_URL = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
/** How long a visitor who pressed "Send" waits for the check before we give up. */
export const TOKEN_TIMEOUT_MS = 30_000;
/** Narrower than this, Cloudflare's standard widget does not fit. */
const FLEXIBLE_MIN_WIDTH = 300;

export interface TurnstileOptions {
  sitekey: string;
  theme: "light";
  size: "flexible" | "compact";
  appearance: "interaction-only";
  retry: "never";
  callback: (token: string) => void;
  "expired-callback": () => void;
  "error-callback": () => boolean;
  "before-interactive-callback": () => void;
  "after-interactive-callback": () => void;
}

export interface TurnstileApi {
  render: (container: HTMLElement, options: TurnstileOptions) => string | undefined;
  reset: (widgetId: string) => void;
  remove: (widgetId: string) => void;
}

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

let loading: Promise<TurnstileApi> | undefined;

/** Adds Cloudflare's script once. After a failure the next call tries again. */
function loadTurnstile(): Promise<TurnstileApi> {
  if (window.turnstile) return Promise.resolve(window.turnstile);
  loading ??= new Promise<TurnstileApi>((resolve, reject) => {
    const script = document.createElement("script");
    const fail = () => {
      script.remove();
      reject(new Error("Turnstile did not load"));
    };
    script.src = SCRIPT_URL;
    script.async = true;
    script.onload = () => (window.turnstile ? resolve(window.turnstile) : fail());
    script.onerror = fail;
    document.head.append(script);
  }).finally(() => {
    loading = undefined;
  });
  return loading;
}

export interface TurnstileWidget {
  /** Starts the check early, so that a token is usually ready by the time of sending. */
  prepare: () => void;
  /** A fresh single-use token, or undefined when the check could not be completed. */
  getToken: () => Promise<string | undefined>;
  destroy: () => void;
}

/** Stays invisible unless Cloudflare wants the visitor to interact (ARD §4). */
export function createTurnstileWidget(
  container: HTMLElement,
  sitekey: string | undefined,
): TurnstileWidget {
  let api: TurnstileApi | undefined;
  let widgetId: string | undefined;
  let mounting = false;
  let destroyed = false;
  let token: string | undefined;
  /** The last check failed or its token was used, so the next one needs a reset. */
  let finished = false;
  /** Resolves the pending getToken(). The form only ever has one. */
  let waiting: ((token: string | undefined) => void) | undefined;

  const settle = (result: string | undefined) => {
    finished = result === undefined || waiting !== undefined;
    if (waiting) waiting(result);
    else token = result;
  };

  const mount = async () => {
    if (mounting) return;
    mounting = true;
    try {
      api = await loadTurnstile();
      if (destroyed || !sitekey) return;
      widgetId = api.render(container, {
        sitekey,
        theme: "light",
        size: container.clientWidth >= FLEXIBLE_MIN_WIDTH ? "flexible" : "compact",
        appearance: "interaction-only",
        // The next attempt to send resets it.
        retry: "never",
        callback: settle,
        // Cloudflare then fetches the next token by itself.
        "expired-callback": () => {
          token = undefined;
        },
        "error-callback": () => {
          settle(undefined);
          return true; // handled, so Cloudflare does not log it to the console
        },
        // For styling: the widget is visible only in between.
        "before-interactive-callback": () => {
          container.dataset.interactive = "true";
        },
        "after-interactive-callback": () => {
          delete container.dataset.interactive;
        },
      });
    } catch {
      settle(undefined);
    } finally {
      mounting = false;
    }
  };

  return {
    prepare: () => {
      if (sitekey && widgetId === undefined) void mount();
    },
    getToken: () => {
      if (!sitekey) return Promise.resolve(undefined);
      if (token !== undefined) {
        const ready = token;
        token = undefined;
        finished = true;
        return Promise.resolve(ready);
      }
      return new Promise((resolve) => {
        const timer = setTimeout(() => waiting?.(undefined), TOKEN_TIMEOUT_MS);
        waiting = (result) => {
          clearTimeout(timer);
          waiting = undefined;
          resolve(result);
        };
        if (widgetId === undefined) void mount();
        else if (finished) {
          finished = false;
          api?.reset(widgetId);
        }
      });
    },
    destroy: () => {
      destroyed = true;
      waiting?.(undefined);
      if (widgetId !== undefined) api?.remove(widgetId);
    },
  };
}
