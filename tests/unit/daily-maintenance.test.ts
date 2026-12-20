import { runDailyMaintenance, type DailyMaintenanceDeps } from "@/server/daily-maintenance";
import type { EmailMessage } from "@/server/email/service";
import { waitingInquiriesReminder } from "@/server/email/templates";
import { ServiceError } from "@/server/errors";
import type { WaitingInquiry } from "@/types/inquiry";

const NOW = new Date("2026-12-20T06:10:00Z");
const waiting: WaitingInquiry = {
  created_at: "2026-12-18T09:00:00+00:00",
  full_name: "Ada Example",
  work_email: "ada@prospect.example",
  company: null,
};

function setup(total: number, config: Partial<DailyMaintenanceDeps["config"]> = {}) {
  const emails: EmailMessage[] = [];
  const deps = {
    store: {
      deleteSpam: vi.fn(async () => 2),
      listWaiting: vi.fn(async () => ({ total, oldest: total ? [waiting] : [] })),
    },
    email: { send: vi.fn(async (message: EmailMessage) => void emails.push(message)) },
    logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn() },
    config: { notifyTo: "team@trisys.example", studioUrl: undefined, ...config },
  };
  return { deps, emails };
}

describe("runDailyMaintenance", () => {
  it("uses 30 days for spam and 24 hours for waiting inquiries", async () => {
    const { deps, emails } = setup(0);
    expect(await runDailyMaintenance(deps, NOW)).toBe(true);
    expect(deps.store.deleteSpam).toHaveBeenCalledWith(new Date("2026-11-20T06:10:00Z"));
    expect(deps.store.listWaiting).toHaveBeenCalledWith(new Date("2026-12-19T06:10:00Z"), 50);
    expect(emails).toEqual([]);
  });

  it("uses one idempotency key per day, however often the job runs", async () => {
    const { deps, emails } = setup(1);
    await runDailyMaintenance(deps, NOW);
    await runDailyMaintenance(deps, new Date("2026-12-20T06:50:00Z"));
    await runDailyMaintenance(deps, new Date("2026-12-21T06:10:00Z"));
    const [first, sameDay, nextDay] = emails.map((mail) => mail.idempotencyKey);
    expect(sameDay).toBe(first);
    expect(nextDay).not.toBe(first);
  });

  it("still checks for waiting inquiries when the clean-up fails", async () => {
    const { deps, emails } = setup(1);
    deps.store.deleteSpam.mockRejectedValue(new ServiceError("db_57014"));
    expect(await runDailyMaintenance(deps, NOW)).toBe(false);
    expect(emails).toHaveLength(1);
    expect(deps.logger.error).toHaveBeenCalledWith("spam_cleanup_failed", { reason: "db_57014" });
  });

  it("fails when there is nobody to remind", async () => {
    const { deps } = setup(1, { notifyTo: undefined });
    expect(await runDailyMaintenance(deps, NOW)).toBe(false);
    expect(deps.logger.error).toHaveBeenCalledWith("waiting_check_failed", {
      reason: "not_configured",
    });
  });
});

describe("waitingInquiriesReminder", () => {
  it("lists who is waiting, says how many are not listed, and escapes their input", () => {
    const { subject, text, html } = waitingInquiriesReminder({
      total: 3,
      oldest: [{ ...waiting, full_name: "<b>Ada</b>\nExample", company: "A&B" }],
      studioUrl: "https://studio.example/",
    });
    expect(subject).toBe("[ACTION NEEDED] 3 inquiries are waiting for a reply");
    expect(text).toContain("- 2026-12-18 · <b>Ada</b> Example · ada@prospect.example · A&B");
    expect(text).toContain("…and 2 more.");
    expect(text).toContain("Open in Supabase: https://studio.example/");
    expect(html).toContain("&lt;b&gt;Ada&lt;/b&gt; Example");
    expect(html).not.toContain("<b>");
  });

  it("uses the singular for one inquiry", () => {
    const { subject, text } = waitingInquiriesReminder({
      total: 1,
      oldest: [waiting],
      studioUrl: undefined,
    });
    expect(subject).toBe("[ACTION NEEDED] 1 inquiry is waiting for a reply");
    expect(text).not.toMatch(/more\.|Supabase:/);
  });
});
