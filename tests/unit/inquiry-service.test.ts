import type { Inquiry } from "@/lib/schema";
import type { EmailMessage } from "@/server/email/service";
import { ServiceError } from "@/server/errors";
import { submitInquiry, type InquiryContext, type InquiryDeps } from "@/server/inquiry-service";
import type { InquiryRow, NewInquiry } from "@/types/inquiry";

const inquiry: Inquiry = {
  fullName: "Ada Example",
  workEmail: "ada@prospect.example",
  problem: "We copy orders between two systems by hand.",
  consent: true,
  turnstileToken: "token",
  idempotencyKey: "00000000-0000-4000-8000-000000000001",
};
const context: InquiryContext = { ip: "203.0.113.7", country: "AE", userAgent: "test" };

/** Every provider working; override the ones a test is about. */
function setup(overrides: Partial<InquiryDeps> = {}) {
  const emails: EmailMessage[] = [];
  const deferred: (() => Promise<void>)[] = [];
  const logger = { info: vi.fn(), warn: vi.fn(), error: vi.fn() };
  const store = {
    insert: vi.fn(async (record: NewInquiry) => ({
      status: "stored" as const,
      row: { ...record, id: "row-1", created_at: "2026-12-20T08:00:00Z" } as InquiryRow,
    })),
    hasKey: vi.fn(async () => false),
    countRecent: vi.fn(async () => 0),
    deleteSpam: vi.fn(async () => 0),
    listWaiting: vi.fn(async () => ({ total: 0, oldest: [] })),
  };
  const deps: InquiryDeps = {
    spamGuard: { isHuman: vi.fn(async () => true) },
    rateLimiter: { isLimited: vi.fn(async () => false) },
    store,
    email: { send: vi.fn(async (message: EmailMessage) => void emails.push(message)) },
    notifier: { notify: vi.fn(async () => undefined) },
    logger,
    defer: (task) => void deferred.push(task),
    config: {
      ipHashSalt: "placeholder-salt",
      notifyTo: "team@trisys.example",
      studioUrl: undefined,
      bookingUrl: undefined,
    },
    ...overrides,
  };
  return { deps, emails, deferred, logger, store };
}

const down = (code: string) => async () => {
  throw new ServiceError(code);
};

describe("submitInquiry", () => {
  it("stores, emails the team and the prospect, and defers the webhook", async () => {
    const { deps, emails, deferred, logger } = setup();
    expect(await submitInquiry(inquiry, context, deps)).toBe("accepted");
    expect(emails.map((mail) => mail.to).sort()).toEqual([
      "ada@prospect.example",
      "team@trisys.example",
    ]);
    expect(new Set(emails.map((mail) => mail.idempotencyKey)).size).toBe(2);
    expect(deps.notifier.notify).not.toHaveBeenCalled();
    await Promise.all(deferred.map((task) => task()));
    expect(deps.notifier.notify).toHaveBeenCalledOnce();
    expect(logger.info).toHaveBeenCalledWith("inquiry_accepted", {
      stored: true,
      teamEmail: true,
      autoReply: true,
    });
  });

  it("touches no provider for a filled honeypot", async () => {
    const { deps, store } = setup();
    const outcome = await submitInquiry({ ...inquiry, website_url: "x" }, context, deps);
    expect(outcome).toBe("accepted");
    expect(deps.spamGuard.isHuman).not.toHaveBeenCalled();
    expect(store.hasKey).not.toHaveBeenCalled();
  });

  it("tells a failed spam check apart from one that could not be made", async () => {
    const rejected = setup({ spamGuard: { isHuman: async () => false } });
    expect(await submitInquiry(inquiry, context, rejected.deps)).toBe("spam_rejected");
    const broken = setup({ spamGuard: { isHuman: down("internal-error") } });
    expect(await submitInquiry(inquiry, context, broken.deps)).toBe("spam_check_unavailable");
    expect(broken.logger.warn).toHaveBeenCalledWith("spam_check_unavailable", {
      reason: "internal-error",
    });
    for (const { store, emails } of [rejected, broken]) {
      expect(store.insert).not.toHaveBeenCalled();
      expect(emails).toEqual([]);
    }
  });

  it("replays a stored inquiry even if its token is spent by now", async () => {
    const { deps, store, emails } = setup({ spamGuard: { isHuman: async () => false } });
    store.hasKey.mockResolvedValue(true);
    expect(await submitInquiry(inquiry, context, deps)).toBe("accepted");
    expect(emails).toEqual([]);
  });

  it("sends nothing when the same submission was stored a moment earlier", async () => {
    const { deps, store, emails, deferred } = setup();
    store.insert.mockResolvedValue({ status: "duplicate" } as never);
    expect(await submitInquiry(inquiry, context, deps)).toBe("accepted");
    expect(emails).toEqual([]);
    expect(deferred).toEqual([]);
  });

  it("refuses a visitor over the limit", async () => {
    const { deps, store } = setup({ rateLimiter: { isLimited: async () => true } });
    expect(await submitInquiry(inquiry, context, deps)).toBe("rate_limited");
    expect(store.insert).not.toHaveBeenCalled();
  });

  it.each([
    ["the limiter is down", {}, context, "db_unreachable"],
    ["the IP is unknown", {}, { ...context, ip: undefined }, "no_client_ip"],
    ["no salt is configured", { ipHashSalt: undefined }, context, "no_salt"],
  ])("lets the lead through and warns when %s (owner Q16)", async (_name, config, from, reason) => {
    const { deps, logger, store } = setup({
      rateLimiter: { isLimited: down("db_unreachable") },
    });
    deps.config = { ...deps.config, ...config };
    expect(await submitInquiry(inquiry, from, deps)).toBe("accepted");
    expect(store.insert).toHaveBeenCalledOnce();
    expect(logger.warn).toHaveBeenCalledWith("rate_limit_unavailable", { reason });
  });

  it("flags the team email when the insert fails", async () => {
    const { deps, store, emails, deferred } = setup();
    store.insert.mockImplementation(down("db_unreachable"));
    expect(await submitInquiry(inquiry, context, deps)).toBe("accepted");
    expect(emails.map((mail) => mail.subject)).toEqual([
      "[DB WRITE FAILED] New inquiry: Ada Example",
      "We received your inquiry",
    ]);
    expect(deferred).toEqual([]);
  });

  it("confirms nothing to the prospect when neither the database nor the team has it", async () => {
    const send = vi.fn(down("http_500"));
    const { deps, store } = setup({ email: { send } });
    store.insert.mockImplementation(down("db_unreachable"));
    expect(await submitInquiry(inquiry, context, deps)).toBe("undeliverable");
    expect(send).toHaveBeenCalledOnce();
  });

  it("reports a missing team address as a failed team email", async () => {
    const { deps, logger, emails } = setup();
    deps.config = { ...deps.config, notifyTo: undefined };
    expect(await submitInquiry(inquiry, context, deps)).toBe("accepted");
    expect(emails).toHaveLength(1);
    expect(logger.error).toHaveBeenCalledWith("team_email_failed", { reason: "not_configured" });
  });
});
