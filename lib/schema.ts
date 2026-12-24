import * as z from "zod/mini";

import { HONEYPOT_FIELD } from "./inquiry-fields";

/**
 * Inquiry form rules (ARD §6.2), shared by the browser form and the API route.
 * - Built with zod/mini: the same engine as zod, several times smaller in the browser.
 * - Errors are codes, not sentences. The UI maps them to copy, so this file holds no
 *   text to translate.
 */

/** Same lists as the CHECK constraints in supabase/migrations/0003 and 0004 (budget). */
export const INQUIRY_TYPES = ["general", "quotation", "consultation"] as const;
export type InquiryType = (typeof INQUIRY_TYPES)[number];

export const SERVICES = ["rag-chatbots", "llm-applications", "ai-agents", "other"] as const;
export type Service = (typeof SERVICES)[number];

/** Rows from before 0004 may hold older values; see legacyBudgetLabels in content/site.ts. */
export const BUDGET_RANGES = [
  "under-1500",
  "1500-5000",
  "5000-15000",
  "15000-plus",
  "unsure",
] as const;
export type BudgetRange = (typeof BUDGET_RANGES)[number];

export const FIELD_ERRORS = ["required", "invalid", "too_short", "too_long"] as const;
export type FieldError = (typeof FIELD_ERRORS)[number];

const fail = (code: FieldError) => ({ error: code });

/** Length in characters as Postgres counts them; `.length` counts an emoji as two. */
const charLength = (value: string) => [...value].length;

/** Removes what Postgres text cannot store (NUL, unpaired surrogates) and outer whitespace. */
const clean = (value: string) =>
  value
    .replaceAll("\0", "")
    .replace(/\p{Surrogate}/gu, "\uFFFD")
    .trim();

const requiredText = (min: number, max: number) =>
  z.string(fail("required")).check(
    z.overwrite(clean),
    z.refine((value) => value !== "", fail("required")),
    z.refine((value) => charLength(value) >= min, fail("too_short")),
    z.refine((value) => charLength(value) <= max, fail("too_long")),
  );

const blankToUndefined = (value: unknown) =>
  typeof value === "string" && clean(value) === "" ? undefined : value;

const optionalField = <T extends z.ZodMiniType>(schema: T) =>
  z.optional(z.pipe(z.transform(blankToUndefined), z.optional(schema)));

/** Tracking data never blocks a lead: too long is cut, malformed is dropped. */
const trackingText = (max: number, normalise: (value: string) => string = (value) => value) =>
  z.catch(
    optionalField(
      z.string().check(z.overwrite((value) => [...normalise(clean(value))].slice(0, max).join(""))),
    ),
    undefined,
  );

const attributionSchema = z.object({
  utmSource: trackingText(200),
  utmMedium: trackingText(200),
  utmCampaign: trackingText(200),
  utmContent: trackingText(200),
  referrer: trackingText(500),
  // Path only: query strings can carry personal data, and the UTM tags are stored separately.
  landingPath: trackingText(500, (value) => value.replace(/[?#].*$/s, "")),
});

export const inquirySchema = z.object({
  fullName: requiredText(2, 120),
  workEmail: z.string(fail("required")).check(
    z.overwrite((value) => clean(value).toLowerCase()),
    z.refine((value) => value !== "", fail("required")),
    z.refine((value) => charLength(value) <= 254, fail("too_long")),
    z.refine((value) => z.regexes.email.test(value), fail("invalid")),
  ),
  company: optionalField(
    z.string(fail("invalid")).check(
      z.overwrite(clean),
      z.refine((value) => charLength(value) <= 200, fail("too_long")),
    ),
  ),
  inquiryType: optionalField(z.enum(INQUIRY_TYPES, fail("invalid"))),
  service: optionalField(z.enum(SERVICES, fail("invalid"))),
  budgetTimeline: optionalField(z.enum(BUDGET_RANGES, fail("invalid"))),
  problem: requiredText(20, 4000),
  consent: z.literal(true, fail("required")),
  [HONEYPOT_FIELD]: z.optional(z.string(fail("invalid"))),
  // 2048 is the longest token Turnstile issues.
  turnstileToken: z.string(fail("required")).check(
    z.refine((value) => value !== "", fail("required")),
    z.refine((value) => value.length <= 2048, fail("invalid")),
  ),
  idempotencyKey: z.uuid(fail("invalid")),
  attribution: z.catch(z.optional(attributionSchema), undefined),
});

/** Validated and normalised inquiry. */
export type Inquiry = z.output<typeof inquirySchema>;
export type InquiryField = keyof Inquiry;

export type FieldErrors = Partial<Record<InquiryField, FieldError>>;

export type InquiryParseResult =
  { ok: true; data: Inquiry } | { ok: false; fieldErrors: FieldErrors };

const isFieldError = (value: string): value is FieldError =>
  (FIELD_ERRORS as readonly string[]).includes(value);

/** Validates an inquiry, reporting the first problem of each field. */
export function parseInquiry(body: unknown): InquiryParseResult {
  const result = inquirySchema.safeParse(body);
  if (result.success) return { ok: true, data: result.data };
  const fieldErrors: FieldErrors = {};
  for (const issue of result.error.issues) {
    const field = issue.path[0] as InquiryField | undefined;
    if (field === undefined) continue;
    fieldErrors[field] ??= isFieldError(issue.message) ? issue.message : "invalid";
  }
  return { ok: false, fieldErrors };
}
