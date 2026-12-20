import { randomUUID } from "node:crypto";
import { after } from "next/server";

import { inquiryApiCopy } from "@/content/site";
import { parseInquiry, type FieldErrors } from "@/lib/schema";
import { errorCode } from "@/server/errors";
import { createInquiryDeps } from "@/server/inquiry-deps";
import { submitInquiry, type InquiryContext, type InquiryOutcome } from "@/server/inquiry-service";
import { clientIp } from "@/server/ip-hash";
import { createLogger } from "@/server/logger";
import { RATE_LIMIT_WINDOW_SECONDS } from "@/server/rate-limit";
import { readJson } from "@/server/read-json";
import type { InquiryErrorCode, InquiryResponse } from "@/types/api";

/** Fits the longest valid inquiry, even with every character escaped. */
const MAX_BODY_BYTES = 64 * 1024;

const FAILURES = {
  spam_rejected: { status: 403, code: "spam_check_failed" },
  rate_limited: { status: 429, code: "rate_limited" },
  spam_check_unavailable: { status: 503, code: "server_error" },
  undeliverable: { status: 500, code: "server_error" },
} as const satisfies Record<
  Exclude<InquiryOutcome, "accepted">,
  { status: number; code: InquiryErrorCode }
>;

/** Inquiry form endpoint (ARD §5). The pipeline itself is in server/inquiry-service.ts. */
export async function POST(request: Request): Promise<Response> {
  const requestId = randomUUID();
  const logger = createLogger(requestId);

  const reply = (status: number, body: InquiryResponse) =>
    Response.json(body, {
      status,
      headers: {
        "Cache-Control": "no-store",
        "X-Request-Id": requestId,
        ...(status === 429 && { "Retry-After": String(RATE_LIMIT_WINDOW_SECONDS) }),
      },
    });
  const refuse = (status: number, code: InquiryErrorCode, fieldErrors?: FieldErrors) =>
    reply(status, {
      ok: false,
      error: { code, message: inquiryApiCopy[code], ...(fieldErrors && { fieldErrors }) },
    });

  try {
    const body = await readJson(request, MAX_BODY_BYTES);
    if (!body.ok) return refuse(body.status, "invalid_request");
    const inquiry = parseInquiry(body.value);
    if (!inquiry.ok) return refuse(400, "validation_failed", inquiry.fieldErrors);

    const outcome = await submitInquiry(
      inquiry.data,
      readContext(request.headers),
      createInquiryDeps(logger, (task) => after(task)),
    );
    if (outcome === "accepted") return reply(200, { ok: true });
    const { status, code } = FAILURES[outcome];
    return refuse(status, code);
  } catch (error) {
    logger.error("inquiry_unexpected_error", { reason: errorCode(error) });
    return refuse(500, "server_error");
  }
}

function readContext(headers: Headers): InquiryContext {
  const country = headers.get("x-vercel-ip-country");
  return {
    ip: clientIp(headers),
    country: country && /^[A-Z]{2}$/.test(country) ? country : undefined,
    userAgent: headers.get("user-agent")?.slice(0, 500),
  };
}
