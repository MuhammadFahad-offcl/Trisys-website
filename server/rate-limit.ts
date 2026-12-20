import "server-only";

import type { InquiryStore } from "./inquiry-store";

export const MAX_INQUIRIES_PER_WINDOW = 3;
export const RATE_LIMIT_WINDOW_SECONDS = 60 * 60;

/** Throws a ServiceError when it cannot decide; the caller then lets the visitor through. */
export interface RateLimiter {
  isLimited(ipHash: string): Promise<boolean>;
}

/**
 * Counts stored inquiries, so the limit holds across all serverless instances.
 * Requests arriving at the same instant can each see the same count; every one still
 * needs its own single-use Turnstile token. If traffic outgrows this, implement
 * RateLimiter on Upstash Redis and swap it in server/inquiry-deps.ts.
 */
export const createStoreRateLimiter = (store: InquiryStore): RateLimiter => ({
  async isLimited(ipHash) {
    const since = new Date(Date.now() - RATE_LIMIT_WINDOW_SECONDS * 1000);
    const recent = await store.countRecent(ipHash, since, MAX_INQUIRIES_PER_WINDOW);
    return recent >= MAX_INQUIRIES_PER_WINDOW;
  },
});
