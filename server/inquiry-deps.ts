import "server-only";

import { publicEnv } from "@/lib/public-env";

import { resendEmailService } from "./email/resend";
import { getServerEnv } from "./env";
import type { InquiryDeps } from "./inquiry-service";
import { supabaseInquiryStore } from "./inquiry-store";
import type { Logger } from "./logger";
import { createStoreRateLimiter } from "./rate-limit";
import { turnstileSpamGuard } from "./turnstile";
import { n8nNotifier } from "./webhook";

/** The real providers. To swap one (e.g. the rate limiter), change its line here. */
export function createInquiryDeps(logger: Logger, defer: InquiryDeps["defer"]): InquiryDeps {
  const env = getServerEnv();
  return {
    spamGuard: turnstileSpamGuard,
    rateLimiter: createStoreRateLimiter(supabaseInquiryStore),
    store: supabaseInquiryStore,
    email: resendEmailService,
    notifier: n8nNotifier,
    logger,
    defer,
    config: {
      ipHashSalt: env.IP_HASH_SALT,
      notifyTo: env.INQUIRY_NOTIFY_TO,
      studioUrl: env.SUPABASE_STUDIO_URL,
      bookingUrl: publicEnv.bookingUrl,
    },
  };
}
