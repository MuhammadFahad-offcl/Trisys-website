/** Form constants kept apart from `lib/schema.ts`, so that using them does not load Zod. */

/** Hidden field that only bots fill in (ARD §6.2). */
export const HONEYPOT_FIELD = "website_url";

/** Fields the visitor sees, in page order. */
export const VISIBLE_FIELDS = [
  "fullName",
  "workEmail",
  "company",
  "inquiryType",
  "service",
  "budgetTimeline",
  "problem",
  "consent",
] as const;
export type VisibleField = (typeof VISIBLE_FIELDS)[number];
