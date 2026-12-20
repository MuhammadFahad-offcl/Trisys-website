import { PLAUSIBLE_ORIGIN } from "./plausible";

/**
 * Security headers for every response (ARD §8.4), set in next.config.ts so that the pages
 * stay static.
 *
 * `'unsafe-inline'` for scripts is the price of that: Next.js puts its page data in inline
 * scripts, and allowing only those needs a nonce, which means rendering every request. The
 * policy still limits where scripts, frames and requests may go. Booking is an ordinary
 * link to Cal.com, so it needs no entry here; embedding the calendar would.
 */
const TURNSTILE_ORIGIN = "https://challenges.cloudflare.com";

export interface SecurityHeaderOptions {
  /** Plausible is only allowed when it is switched on. */
  analytics: boolean;
  /** React's development build uses eval, and hot reload uses a WebSocket. */
  development: boolean;
}

export function contentSecurityPolicy({ analytics, development }: SecurityHeaderOptions): string {
  const provider = analytics ? [PLAUSIBLE_ORIGIN] : [];
  const directives: Record<string, readonly string[]> = {
    "default-src": ["'self'"],
    "script-src": [
      ...["'self'", "'unsafe-inline'", TURNSTILE_ORIGIN, ...provider],
      ...(development ? ["'unsafe-eval'"] : []),
    ],
    "style-src": ["'self'", "'unsafe-inline'"],
    "img-src": ["'self'", "data:"],
    "font-src": ["'self'"],
    "connect-src": ["'self'", ...provider, ...(development ? ["ws:"] : [])],
    "frame-src": [TURNSTILE_ORIGIN],
    "object-src": ["'none'"],
    "base-uri": ["'self'"],
    "form-action": ["'self'"],
    "frame-ancestors": ["'none'"],
  };
  return Object.entries(directives)
    .map(([name, sources]) => `${name} ${sources.join(" ")}`)
    .join("; ");
}

export const securityHeaders = (options: SecurityHeaderOptions) => [
  { key: "Content-Security-Policy", value: contentSecurityPolicy(options) },
  // Browsers ignore this one over plain HTTP, so it does not affect localhost.
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  // For browsers that predate frame-ancestors.
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
  },
];
