import { randomUUID } from "node:crypto";

import { isAuthorizedCron } from "@/server/cron-auth";
import { getServerEnv } from "@/server/env";
import { errorCode } from "@/server/errors";
import { supabaseInquiryStore } from "@/server/inquiry-store";
import { createLogger } from "@/server/logger";

/**
 * Keeps the free-tier Supabase project from being paused (ARD §3.2). Called by Vercel
 * Cron every 3 days (vercel.json). Reading the request headers first also guarantees
 * that the route is never prerendered.
 */
export async function GET(request: Request): Promise<Response> {
  const reply = (status: number) =>
    Response.json({ ok: status === 200 }, { status, headers: { "Cache-Control": "no-store" } });

  if (!isAuthorizedCron(request, getServerEnv().CRON_SECRET)) return reply(401);
  const logger = createLogger(randomUUID());
  try {
    await supabaseInquiryStore.ping();
    logger.info("keepalive_ok");
    return reply(200);
  } catch (error) {
    logger.error("keepalive_failed", { reason: errorCode(error) });
    return reply(503);
  }
}
