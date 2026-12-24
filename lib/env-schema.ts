import { z } from "zod";

/**
 * Environment variable schemas (ARD §10 + owner decisions in IMPLEMENTATION_PLAN §9).
 *
 * This module is pure: it never reads `process.env` itself, so it can be used by
 * `next.config.ts` (build-time validation), `server/env.ts` (runtime access),
 * tests and the launch-check script. It must never be imported by client code;
 * browser code reads `lib/public-env.ts` instead, which keeps Zod out of the bundle.
 */

/** `.env` files produce empty strings for `KEY=`; treat those as "not set". */
const blankToUndefined = (value: unknown) =>
  typeof value === "string" && value.trim() === "" ? undefined : value;

const optional = <T extends z.ZodType>(schema: T) =>
  z.preprocess(blankToUndefined, schema.optional());

/** Unlike `z.httpUrl()`, also accepts localhost and IP hosts, which local Supabase uses. */
const webUrl = () => z.url({ protocol: /^https?$/ });

const flag = () => z.preprocess(blankToUndefined, z.stringbool().default(false));

const secret = (minLength: number) =>
  optional(z.string().min(minLength, `must be at least ${minLength} characters`));

/** "Name <address@domain>" or a bare address. */
const fromAddress = z
  .string()
  .regex(/^(?:[^<>]+<[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+>|[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+)$/, {
    message: 'must be "Name <address@domain>" or an email address',
  });

/** International format, so that the same digits work in `tel:` and WhatsApp links. */
const phoneNumber = z
  .string()
  .trim()
  .regex(/^\+[1-9](?:[ -]?\d){7,14}$/, {
    message: 'must be an international number such as "+44 20 7946 0000", without brackets',
  });

export const serverEnvSchema = z.object({
  SUPABASE_URL: optional(webUrl()),
  SUPABASE_SERVICE_ROLE_KEY: secret(20),
  SUPABASE_STUDIO_URL: optional(webUrl()),
  TURNSTILE_SECRET_KEY: secret(10),
  RESEND_API_KEY: secret(10),
  INQUIRY_NOTIFY_TO: optional(z.email()),
  INQUIRY_FROM: optional(fromAddress),
  IP_HASH_SALT: secret(16),
  N8N_INQUIRY_WEBHOOK_URL: optional(webUrl()),
  CRON_SECRET: secret(16),
  TRISYS_PHONE: optional(phoneNumber),
  FEATURE_CASE_STUDIES: flag(),
  FEATURE_TEAM: flag(),
  FEATURE_IMPACT: flag(),
});

export const ANALYTICS_PROVIDERS = ["plausible"] as const;

export const publicEnvSchema = z
  .object({
    NEXT_PUBLIC_SITE_URL: z.preprocess(
      blankToUndefined,
      webUrl().default("https://trisys.solutions"),
    ),
    NEXT_PUBLIC_TURNSTILE_SITE_KEY: optional(z.string().min(1)),
    NEXT_PUBLIC_BOOKING_URL: optional(webUrl()),
    NEXT_PUBLIC_ANALYTICS_PROVIDER: optional(z.enum(ANALYTICS_PROVIDERS)),
    NEXT_PUBLIC_ANALYTICS_ID: optional(
      z.string().regex(/^pa-[\w-]+$/, {
        message: 'must be the script name from the Plausible snippet, "pa-…" without ".js"',
      }),
    ),
    NEXT_PUBLIC_CONSENT_BANNER: flag(),
  })
  .superRefine((env, ctx) => {
    if (env.NEXT_PUBLIC_ANALYTICS_PROVIDER && !env.NEXT_PUBLIC_ANALYTICS_ID) {
      ctx.addIssue({
        code: "custom",
        path: ["NEXT_PUBLIC_ANALYTICS_ID"],
        message: "is required when NEXT_PUBLIC_ANALYTICS_PROVIDER is set",
      });
    }
  });

export type ServerEnv = z.infer<typeof serverEnvSchema>;
export type PublicEnv = z.infer<typeof publicEnvSchema>;

/**
 * Variables that must be present for a production deployment. Optional ones
 * (n8n webhook, Studio URL, analytics, booking URL, phone number)
 * are left out on purpose; the launch-check script (Phase 8) adds its own list.
 */
export const REQUIRED_IN_PRODUCTION = [
  "SUPABASE_URL",
  "SUPABASE_SERVICE_ROLE_KEY",
  "TURNSTILE_SECRET_KEY",
  "NEXT_PUBLIC_TURNSTILE_SITE_KEY",
  "RESEND_API_KEY",
  "INQUIRY_NOTIFY_TO",
  "INQUIRY_FROM",
  "IP_HASH_SALT",
  "CRON_SECRET",
] as const satisfies readonly (keyof ServerEnv | keyof PublicEnv)[];

/**
 * Cloudflare's public test keys, site and secret. They accept (or refuse) everyone, so a
 * production site that uses one has no spam protection.
 * https://developers.cloudflare.com/turnstile/troubleshooting/testing/
 */
export const TURNSTILE_TEST_KEY = /\b[123]x0{20}(?:AA|AB|BB|FF)\b|\b[123]x0{31}AA\b/;

export const isTurnstileTestKey = (value: string | undefined): boolean =>
  value !== undefined && TURNSTILE_TEST_KEY.test(value);

export type EnvSource = Readonly<Record<string, string | undefined>>;

export type EnvResult =
  { ok: true; server: ServerEnv; public: PublicEnv } | { ok: false; errors: string[] };

/**
 * Production deploys (and the launch check) must have every required variable. Netlify sets
 * NETLIFY and CONTEXT during the build only, so this guards builds, not running functions.
 */
export function shouldRequireAllEnv(source: EnvSource): boolean {
  const netlifyProduction = source.NETLIFY === "true" && source.CONTEXT === "production";
  return netlifyProduction || source.REQUIRE_ALL_ENV === "true";
}

/**
 * Validate the environment. Error messages name the variable and the rule it
 * broke but never echo its value, so secrets cannot leak into build logs.
 */
export function validateEnv(source: EnvSource, options: { requireAll: boolean }): EnvResult {
  const errors: string[] = [];
  const server = serverEnvSchema.safeParse(source);
  const pub = publicEnvSchema.safeParse(source);

  for (const result of [server, pub]) {
    if (!result.success) {
      for (const issue of result.error.issues) {
        errors.push(`${issue.path.join(".")}: ${issue.message}`);
      }
    }
  }

  if (options.requireAll) {
    for (const name of REQUIRED_IN_PRODUCTION) {
      if (blankToUndefined(source[name]) === undefined) {
        errors.push(`${name}: is required in production`);
      }
    }
    for (const name of ["NEXT_PUBLIC_TURNSTILE_SITE_KEY", "TURNSTILE_SECRET_KEY"]) {
      if (isTurnstileTestKey(source[name])) {
        errors.push(`${name}: is one of Cloudflare's test keys, which let every bot through`);
      }
    }
  }

  if (errors.length > 0 || !server.success || !pub.success) {
    return { ok: false, errors: [...new Set(errors)].sort() };
  }
  return { ok: true, server: server.data, public: pub.data };
}

export function formatEnvErrors(errors: readonly string[]): string {
  return [
    "Invalid environment variables:",
    ...errors.map((error) => `  - ${error}`),
    "See .env.example for the full list and expected formats.",
  ].join("\n");
}
