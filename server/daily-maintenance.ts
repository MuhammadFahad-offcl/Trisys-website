import "server-only";

import { createHash } from "node:crypto";

import type { EmailService } from "./email/service";
import { waitingInquiriesReminder } from "./email/templates";
import { errorCode, ServiceError } from "./errors";
import type { InquiryStore } from "./inquiry-store";
import type { Logger } from "./logger";

const HOUR_MS = 60 * 60 * 1000;
/** ARD §7. Counted from the day the inquiry arrived, not from when it was marked. */
export const SPAM_RETENTION_MS = 30 * 24 * HOUR_MS;
/** An inquiry still "new" after this long may be one whose team email never arrived. */
export const WAITING_AFTER_MS = 24 * HOUR_MS;
/** Keeps the email readable; the subject always has the full number. */
const MAX_LISTED = 50;

export interface DailyMaintenanceDeps {
  store: Pick<InquiryStore, "deleteSpam" | "listWaiting">;
  email: EmailService;
  logger: Logger;
  config: { notifyTo: string | undefined; studioUrl: string | undefined };
}

/**
 * The daily job: deletes old spam and reminds the team of inquiries nobody has picked up.
 * Its queries also stop Supabase from pausing a free-tier project (ARD §3.2). The steps
 * are independent; the result is false when either of them failed.
 */
export async function runDailyMaintenance(
  { store, email, logger, config }: DailyMaintenanceDeps,
  now = new Date(),
): Promise<boolean> {
  const before = (age: number) => new Date(now.getTime() - age);
  const step = async (failureEvent: string, task: () => Promise<void>): Promise<boolean> => {
    try {
      await task();
      return true;
    } catch (error) {
      logger.error(failureEvent, { reason: errorCode(error) });
      return false;
    }
  };

  const results = await Promise.all([
    step("spam_cleanup_failed", async () => {
      const count = await store.deleteSpam(before(SPAM_RETENTION_MS));
      logger.info("spam_cleanup_done", { count });
    }),
    step("waiting_check_failed", async () => {
      const { total, oldest } = await store.listWaiting(before(WAITING_AFTER_MS), MAX_LISTED);
      if (total === 0) return logger.info("waiting_check_done", { count: 0 });
      // Logged before sending, so the logs show it even if the email fails again.
      logger.warn("inquiries_waiting", { count: total });
      if (!config.notifyTo) throw new ServiceError("not_configured");
      const content = waitingInquiriesReminder({ total, oldest, studioUrl: config.studioUrl });
      await email.send({
        ...content,
        to: config.notifyTo,
        // The workflow retries, and can be run by hand. The date lets tomorrow's identical reminder through.
        idempotencyKey: `inquiries-waiting/${now.toISOString().slice(0, 10)}/${digest(content.text)}`,
      });
    }),
  ]);
  return results.every(Boolean);
}

const digest = (text: string) => createHash("sha256").update(text).digest("hex").slice(0, 16);
