import { randomUUID } from "node:crypto";

import { isAuthorizedCron } from "@/server/cron-auth";
import { runDailyMaintenance } from "@/server/daily-maintenance";
import { resendEmailService } from "@/server/email/resend";
import { getServerEnv } from "@/server/env";
import { supabaseInquiryStore } from "@/server/inquiry-store";
import { createLogger } from "@/server/logger";

/**
 * Daily job, called by .github/workflows/daily-maintenance.yml; see
 * server/daily-maintenance.ts.
 * Reading the request headers first also guarantees that the route is never prerendered.
 */
export async function GET(request: Request): Promise<Response> {
  const reply = (status: number) =>
    Response.json({ ok: status === 200 }, { status, headers: { "Cache-Control": "no-store" } });

  const env = getServerEnv();
  if (!isAuthorizedCron(request, env.CRON_SECRET)) return reply(401);
  const ok = await runDailyMaintenance({
    store: supabaseInquiryStore,
    email: resendEmailService,
    logger: createLogger(randomUUID()),
    config: { notifyTo: env.INQUIRY_NOTIFY_TO, studioUrl: env.SUPABASE_STUDIO_URL },
  });
  return reply(ok ? 200 : 503);
}
