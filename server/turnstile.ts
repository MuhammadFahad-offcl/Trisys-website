import "server-only";

import * as z from "zod";

import { getServerEnv } from "./env";
import { ServiceError } from "./errors";

export const SITEVERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";
const TIMEOUT_MS = 5000;

/** Codes that mean our setup or Cloudflare failed, not that the visitor did. */
const SERVICE_FAULTS = new Set([
  "missing-input-secret",
  "invalid-input-secret",
  "bad-request",
  "internal-error",
]);

const responseSchema = z.object({
  success: z.boolean(),
  "error-codes": z.array(z.string()).default([]),
});

export interface SpamCheck {
  token: string;
  ip: string | undefined;
  idempotencyKey: string;
}

/** Throws when the check itself could not be made. */
export interface SpamGuard {
  isHuman(check: SpamCheck): Promise<boolean>;
}

export const turnstileSpamGuard: SpamGuard = {
  async isHuman({ token, ip, idempotencyKey }) {
    const secret = getServerEnv().TURNSTILE_SECRET_KEY;
    if (!secret) throw new ServiceError("not_configured");
    const response = await fetch(SITEVERIFY_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        secret,
        response: token,
        remoteip: ip,
        idempotency_key: idempotencyKey,
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    const result = responseSchema.safeParse(await response.json().catch(() => undefined));
    if (!result.success) throw new ServiceError(`http_${response.status}`);
    const fault = result.data["error-codes"].find((code) => SERVICE_FAULTS.has(code));
    if (fault) throw new ServiceError(fault);
    return result.data.success;
  },
};
