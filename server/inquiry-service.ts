import "server-only";

import { HONEYPOT_FIELD } from "@/lib/inquiry-fields";
import type { Inquiry } from "@/lib/schema";
import type { InquiryRow, NewInquiry } from "@/types/inquiry";

import type { EmailService } from "./email/service";
import { autoReply, teamNotification } from "./email/templates";
import { errorCode, ServiceError } from "./errors";
import type { InquiryStore } from "./inquiry-store";
import { hashIp } from "./ip-hash";
import type { Logger } from "./logger";
import type { RateLimiter } from "./rate-limit";
import type { SpamGuard } from "./turnstile";
import type { InquiryNotifier } from "./webhook";

/** What the request itself says about the visitor. */
export interface InquiryContext {
  ip: string | undefined;
  country: string | undefined;
  userAgent: string | undefined;
}

export interface InquiryDeps {
  spamGuard: SpamGuard;
  rateLimiter: RateLimiter;
  store: InquiryStore;
  email: EmailService;
  notifier: InquiryNotifier;
  logger: Logger;
  /** Runs a task after the response has been sent. */
  defer: (task: () => Promise<void>) => void;
  config: {
    ipHashSalt: string | undefined;
    notifyTo: string | undefined;
    studioUrl: string | undefined;
    bookingUrl: string | undefined;
  };
}

export type InquiryOutcome =
  | "accepted"
  | "spam_rejected"
  | "rate_limited"
  /** The spam check could not be made, so nothing was stored or sent. */
  | "spam_check_unavailable"
  /** Neither the database nor the team's inbox has the inquiry. */
  | "undeliverable";

/**
 * The inquiry pipeline (ARD §5): honeypot → Turnstile → rate limit → insert →
 * emails → webhook. A lead counts as received once the database or the team's
 * inbox has it.
 */
export async function submitInquiry(
  inquiry: Inquiry,
  context: InquiryContext,
  deps: InquiryDeps,
): Promise<InquiryOutcome> {
  const { logger } = deps;
  // Bots get a normal success, so they do not learn about the trap (owner Q15).
  if (inquiry[HONEYPOT_FIELD]) {
    logger.info("inquiry_honeypot");
    return "accepted";
  }

  // Looked up beside the spam check: a retry after a lost response carries a Turnstile
  // token that is already spent, and must still get its original success.
  const [alreadyStored, spamCheck] = await Promise.all([
    isAlreadyStored(inquiry, deps),
    checkSpam(inquiry, context, deps),
  ]);
  if (alreadyStored) {
    logger.info("inquiry_replayed");
    return "accepted";
  }
  if (spamCheck !== "human") return spamCheck;

  const ipHash = hashVisitor(context, deps);
  if (ipHash && (await isRateLimited(ipHash, deps))) {
    logger.info("inquiry_rate_limited");
    return "rate_limited";
  }

  const record = toRecord(inquiry, context, ipHash);
  const stored = await insert(record, deps);
  if (stored === "duplicate") {
    // The same submission arrived twice at once; the other request sends the emails.
    logger.info("inquiry_replayed");
    return "accepted";
  }
  return deliver(record, stored, inquiry.idempotencyKey, deps);
}

async function isAlreadyStored(
  { idempotencyKey }: Inquiry,
  { store, logger }: InquiryDeps,
): Promise<boolean> {
  try {
    return await store.hasKey(idempotencyKey);
  } catch (error) {
    logger.warn("idempotency_check_unavailable", { reason: errorCode(error) });
    return false;
  }
}

async function checkSpam(
  { turnstileToken, idempotencyKey }: Inquiry,
  { ip }: InquiryContext,
  { spamGuard, logger }: InquiryDeps,
): Promise<"human" | "spam_rejected" | "spam_check_unavailable"> {
  try {
    if (await spamGuard.isHuman({ token: turnstileToken, ip, idempotencyKey })) return "human";
    logger.info("inquiry_spam_rejected");
    return "spam_rejected";
  } catch (error) {
    logger.warn("spam_check_unavailable", { reason: errorCode(error) });
    return "spam_check_unavailable";
  }
}

function hashVisitor({ ip }: InquiryContext, { config, logger }: InquiryDeps): string | null {
  if (ip && config.ipHashSalt) return hashIp(ip, config.ipHashSalt);
  logger.warn("rate_limit_unavailable", { reason: ip ? "no_salt" : "no_client_ip" });
  return null;
}

/** Fails open (owner Q16): a database outage must not cost a lead, and Turnstile has passed. */
async function isRateLimited(
  ipHash: string,
  { rateLimiter, logger }: InquiryDeps,
): Promise<boolean> {
  try {
    return await rateLimiter.isLimited(ipHash);
  } catch (error) {
    logger.warn("rate_limit_unavailable", { reason: errorCode(error) });
    return false;
  }
}

/** The stored row, or undefined when the database did not confirm the write. */
async function insert(
  record: NewInquiry,
  { store, logger }: InquiryDeps,
): Promise<InquiryRow | "duplicate" | undefined> {
  try {
    const result = await store.insert(record);
    return result.status === "stored" ? result.row : "duplicate";
  } catch (error) {
    logger.error("inquiry_insert_failed", { reason: errorCode(error) });
    return undefined;
  }
}

async function deliver(
  record: NewInquiry,
  stored: InquiryRow | undefined,
  idempotencyKey: string,
  { email, notifier, logger, config, defer }: InquiryDeps,
): Promise<InquiryOutcome> {
  const attempt = async (failureEvent: string, task: () => Promise<void>): Promise<boolean> => {
    try {
      await task();
      return true;
    } catch (error) {
      logger.error(failureEvent, { reason: errorCode(error) });
      return false;
    }
  };
  const notifyTeam = () =>
    attempt("team_email_failed", async () => {
      if (!config.notifyTo) throw new ServiceError("not_configured");
      await email.send({
        ...teamNotification({ inquiry: record, stored, studioUrl: config.studioUrl }),
        to: config.notifyTo,
        replyTo: record.work_email,
        // The two versions differ, and one key must always mean one content.
        idempotencyKey: `inquiry-team-${stored ? "stored" : "unsaved"}/${idempotencyKey}`,
      });
    });
  const confirmToProspect = () =>
    attempt("auto_reply_failed", () =>
      email.send({
        ...autoReply(config.bookingUrl),
        to: record.work_email,
        idempotencyKey: `inquiry-reply/${idempotencyKey}`,
      }),
    );

  if (!stored) {
    // Confirm receipt only once the team has the inquiry: until then nobody does.
    if (!(await notifyTeam())) return "undeliverable";
    const autoReplySent = await confirmToProspect();
    logger.info("inquiry_accepted", { stored: false, teamEmail: true, autoReply: autoReplySent });
    return "accepted";
  }

  defer(async () => {
    await attempt("inquiry_webhook_failed", () => notifier.notify(stored));
  });
  const [teamEmail, autoReplySent] = await Promise.all([notifyTeam(), confirmToProspect()]);
  logger.info("inquiry_accepted", { stored: true, teamEmail, autoReply: autoReplySent });
  return "accepted";
}

function toRecord(
  inquiry: Inquiry,
  { country, userAgent }: InquiryContext,
  ipHash: string | null,
): NewInquiry {
  const { attribution } = inquiry;
  return {
    full_name: inquiry.fullName,
    work_email: inquiry.workEmail,
    company: inquiry.company ?? null,
    inquiry_type: inquiry.inquiryType ?? null,
    service: inquiry.service ?? null,
    budget_timeline: inquiry.budgetTimeline ?? null,
    problem: inquiry.problem,
    consent: inquiry.consent,
    utm_source: attribution?.utmSource ?? null,
    utm_medium: attribution?.utmMedium ?? null,
    utm_campaign: attribution?.utmCampaign ?? null,
    utm_content: attribution?.utmContent ?? null,
    referrer: attribution?.referrer ?? null,
    landing_path: attribution?.landingPath ?? null,
    country: country ?? null,
    ip_hash: ipHash,
    user_agent: userAgent ?? null,
    idempotency_key: inquiry.idempotencyKey,
  };
}
