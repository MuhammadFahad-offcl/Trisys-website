/**
 * Browser-safe configuration. Only `NEXT_PUBLIC_*` values live here, and each is
 * referenced literally so Next.js can inline it at build time. Values were
 * already validated by `lib/env-schema.ts` when `next.config.ts` loaded, so this
 * file only normalises blanks and applies defaults; it deliberately does not
 * import Zod, keeping it out of the client bundle.
 */

const blank = (value: string | undefined): string | undefined =>
  value === undefined || value.trim() === "" ? undefined : value.trim();

export interface AnalyticsConfig {
  provider: "plausible";
  /** Plausible's per-site script name, "pa-…". */
  id: string;
}

export interface PublicEnv {
  siteUrl: string;
  turnstileSiteKey: string | undefined;
  /** Cal.com link. Undefined in local/preview builds; callers fall back to `#contact`. */
  bookingUrl: string | undefined;
  analytics: AnalyticsConfig | undefined;
  consentBanner: boolean;
}

export function readPublicEnv(source: {
  NEXT_PUBLIC_SITE_URL?: string | undefined;
  NEXT_PUBLIC_TURNSTILE_SITE_KEY?: string | undefined;
  NEXT_PUBLIC_BOOKING_URL?: string | undefined;
  NEXT_PUBLIC_ANALYTICS_PROVIDER?: string | undefined;
  NEXT_PUBLIC_ANALYTICS_ID?: string | undefined;
  NEXT_PUBLIC_CONSENT_BANNER?: string | undefined;
}): PublicEnv {
  const provider = blank(source.NEXT_PUBLIC_ANALYTICS_PROVIDER);
  const id = blank(source.NEXT_PUBLIC_ANALYTICS_ID);
  return {
    siteUrl: (blank(source.NEXT_PUBLIC_SITE_URL) ?? "https://trisys.solutions").replace(/\/+$/, ""),
    turnstileSiteKey: blank(source.NEXT_PUBLIC_TURNSTILE_SITE_KEY),
    bookingUrl: blank(source.NEXT_PUBLIC_BOOKING_URL),
    analytics: provider === "plausible" && id ? { provider, id } : undefined,
    consentBanner: ["true", "1", "yes", "on"].includes(
      (blank(source.NEXT_PUBLIC_CONSENT_BANNER) ?? "").toLowerCase(),
    ),
  };
}

export const publicEnv: PublicEnv = readPublicEnv({
  NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL,
  NEXT_PUBLIC_TURNSTILE_SITE_KEY: process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY,
  NEXT_PUBLIC_BOOKING_URL: process.env.NEXT_PUBLIC_BOOKING_URL,
  NEXT_PUBLIC_ANALYTICS_PROVIDER: process.env.NEXT_PUBLIC_ANALYTICS_PROVIDER,
  NEXT_PUBLIC_ANALYTICS_ID: process.env.NEXT_PUBLIC_ANALYTICS_ID,
  NEXT_PUBLIC_CONSENT_BANNER: process.env.NEXT_PUBLIC_CONSENT_BANNER,
});
