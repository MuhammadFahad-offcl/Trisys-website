import "server-only";

import { getServerEnv } from "../env";
import { ServiceError } from "../errors";
import type { EmailService } from "./service";

export const RESEND_URL = "https://api.resend.com/emails";
const TIMEOUT_MS = 8000;

/** Resend through its REST API: a single call, so no SDK, and the timeout is ours to set. */
export const resendEmailService: EmailService = {
  async send({ to, replyTo, subject, html, text, idempotencyKey }) {
    const { RESEND_API_KEY, INQUIRY_FROM } = getServerEnv();
    if (!RESEND_API_KEY || !INQUIRY_FROM) throw new ServiceError("not_configured");
    const response = await fetch(RESEND_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${RESEND_API_KEY}`,
        "Content-Type": "application/json",
        "Idempotency-Key": idempotencyKey,
      },
      body: JSON.stringify({ from: INQUIRY_FROM, to, reply_to: replyTo, subject, html, text }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!response.ok) throw new ServiceError(`http_${response.status}`);
  },
};
