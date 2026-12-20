import type { FieldErrors } from "@/lib/schema";

export type InquiryErrorCode =
  "invalid_request" | "validation_failed" | "spam_check_failed" | "rate_limited" | "server_error";

/** JSON body of every `POST /api/inquiry` response. */
export type InquiryResponse =
  | { ok: true }
  | {
      ok: false;
      error: {
        code: InquiryErrorCode;
        /** Safe to show to the visitor. */
        message: string;
        /** Only with `validation_failed`. */
        fieldErrors?: FieldErrors;
      };
    };
