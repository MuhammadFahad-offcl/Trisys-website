import { HONEYPOT_FIELD, VISIBLE_FIELDS, type VisibleField } from "@/lib/inquiry-fields";
import type { FieldErrors } from "@/lib/schema";
import type { InquiryErrorCode, InquiryResponse } from "@/types/api";

/** Browser side of the inquiry form, without React: reading, checking and sending it. */

/** Longer than the API's slowest path (all its provider timeouts together are 31 s). */
const TIMEOUT_MS = 40_000;

/** What the visitor typed. Validation and clean-up belong to the shared schema. */
export function readDraft(form: HTMLFormElement) {
  const data = new FormData(form);
  const text = (name: string) => {
    const value = data.get(name);
    return typeof value === "string" ? value : "";
  };
  return {
    fullName: text("fullName"),
    workEmail: text("workEmail"),
    company: text("company"),
    inquiryType: text("inquiryType"),
    service: text("service"),
    budgetTimeline: text("budgetTimeline"),
    problem: text("problem"),
    consent: data.has("consent"),
    [HONEYPOT_FIELD]: text(HONEYPOT_FIELD),
  };
}

export type InquiryDraft = ReturnType<typeof readDraft>;
export type VisibleErrors = Partial<Pick<FieldErrors, VisibleField>>;

/** Keeps only errors the visitor can see and fix. */
function visibleErrors(errors: FieldErrors = {}): VisibleErrors {
  return Object.fromEntries(
    VISIBLE_FIELDS.filter((field) => errors[field]).map((field) => [field, errors[field]]),
  );
}

/**
 * The schema brings Zod along, so it is not part of the first page load
 * (docs/ARCHITECTURE.md, Performance budget). The form fetches it ahead of use.
 */
export const loadSchema = () => import("@/lib/schema");

export async function validateDraft(draft: InquiryDraft): Promise<VisibleErrors> {
  try {
    const { parseInquiry } = await loadSchema();
    // The token and key are added on sending; their errors are not the visitor's.
    const result = parseInquiry(draft);
    return result.ok ? {} : visibleErrors(result.fieldErrors);
  } catch {
    // The file did not load. The API applies the same rules and returns the same errors.
    return {};
  }
}

/** Where the visit came from (ARD §6.2). Nothing is stored in the browser for this. */
export function readAttribution(location: Location, referrer: string) {
  const query = new URLSearchParams(location.search);
  const tag = (name: string) => query.get(name) ?? undefined;
  return {
    utmSource: tag("utm_source"),
    utmMedium: tag("utm_medium"),
    utmCampaign: tag("utm_campaign"),
    utmContent: tag("utm_content"),
    // Our own pages are not where the visitor came from.
    referrer: referrer.startsWith(`${location.origin}/`) ? undefined : referrer,
    landingPath: location.pathname,
  };
}

export type SendResult =
  | { status: "accepted" }
  /** The API answered: nothing was stored or sent. */
  | { status: "refused"; code: InquiryErrorCode; errors: VisibleErrors }
  /** The API may have the inquiry, so a retry must reuse its idempotency key. */
  | { status: "unknown" };

export async function sendInquiry(
  draft: InquiryDraft,
  credentials: { turnstileToken: string; idempotencyKey: string },
): Promise<SendResult> {
  try {
    const response = await fetch("/api/inquiry", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...draft,
        ...credentials,
        attribution: readAttribution(window.location, document.referrer),
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    const body = (await response.json()) as InquiryResponse;
    if (body.ok) return { status: "accepted" };
    // On a 500 the database may have stored the row without confirming it.
    if (response.status === 500) return { status: "unknown" };
    const { code, fieldErrors } = body.error;
    const errors = visibleErrors(fieldErrors);
    const nothingToFix = code === "validation_failed" && Object.keys(errors).length === 0;
    return { status: "refused", code: nothingToFix ? "invalid_request" : code, errors };
  } catch {
    // No connection, a timeout, or an error page from the host instead of JSON.
    return { status: "unknown" };
  }
}
