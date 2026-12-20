import { resendEmailService } from "@/server/email/resend";
import { resetServerEnvCache } from "@/server/env";
import { createInquiryDeps } from "@/server/inquiry-deps";
import { supabaseInquiryStore } from "@/server/inquiry-store";
import { createStoreRateLimiter } from "@/server/rate-limit";
import { resetSupabaseAdmin } from "@/server/supabase-admin";
import { turnstileSpamGuard } from "@/server/turnstile";
import { n8nNotifier } from "@/server/webhook";
import type { InquiryRow, NewInquiry } from "@/types/inquiry";

/** The providers with their HTTP calls stubbed. tests/integration uses the real ones. */

const ENV = {
  SUPABASE_URL: "https://db.example.com",
  SUPABASE_SERVICE_ROLE_KEY: "placeholder-service-role",
  TURNSTILE_SECRET_KEY: "placeholder-turnstile",
  RESEND_API_KEY: "placeholder-resend",
  INQUIRY_FROM: "TRISYS <hello@trisys.example>",
  N8N_INQUIRY_WEBHOOK_URL: "https://n8n.example.com/webhook",
};
const setEnv = (values: Record<string, string>) => {
  for (const [name, value] of Object.entries(values)) vi.stubEnv(name, value);
  resetServerEnvCache();
  resetSupabaseAdmin();
};

const http = vi.fn<typeof fetch>();
const respond = (body: unknown, status = 200) =>
  http.mockImplementation(async () => new Response(JSON.stringify(body), { status }));
const sentBody = () => JSON.parse(String(http.mock.calls[0]?.[1]?.body)) as unknown;

beforeEach(() => {
  http.mockReset();
  vi.stubGlobal("fetch", http);
  setEnv(ENV);
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  resetServerEnvCache();
  resetSupabaseAdmin();
});

describe("Turnstile", () => {
  const check = { token: "token", ip: "203.0.113.7", idempotencyKey: "key" };
  const verify = () => turnstileSpamGuard.isHuman(check);

  it("sends the token, IP and idempotency key with the secret", async () => {
    respond({ success: true });
    expect(await verify()).toBe(true);
    expect(sentBody()).toEqual({
      secret: ENV.TURNSTILE_SECRET_KEY,
      response: "token",
      remoteip: "203.0.113.7",
      idempotency_key: "key",
    });
  });

  it.each(["invalid-input-response", "timeout-or-duplicate"])("rejects on %s", async (code) => {
    respond({ success: false, "error-codes": [code] });
    expect(await verify()).toBe(false);
  });

  it.each(["invalid-input-secret", "internal-error"])(
    "does not blame the visitor for %s",
    async (code) => {
      respond({ success: false, "error-codes": [code] });
      await expect(verify()).rejects.toMatchObject({ code });
    },
  );

  it("fails on an answer it does not understand", async () => {
    http.mockResolvedValue(new Response("<html>", { status: 502 }));
    await expect(verify()).rejects.toMatchObject({ code: "http_502" });
  });
});

describe("Resend", () => {
  const message = { to: "a@b.example", subject: "S", html: "<p>", text: "T", idempotencyKey: "k" };

  it("posts the email with its idempotency key", async () => {
    respond({ id: "1" });
    await resendEmailService.send({ ...message, replyTo: "r@b.example" });
    expect(sentBody()).toMatchObject({
      from: ENV.INQUIRY_FROM,
      to: "a@b.example",
      reply_to: "r@b.example",
    });
    const headers = new Headers(http.mock.calls[0]?.[1]?.headers);
    expect(headers.get("idempotency-key")).toBe("k");
  });

  it("throws the status, never the provider's message", async () => {
    respond({ message: "bad address a@b.example" }, 422);
    await expect(resendEmailService.send(message)).rejects.toThrow(/^http_422$/);
  });
});

describe("n8n webhook", () => {
  const row = { id: "1", ip_hash: "hash" } as InquiryRow;

  it("sends the row without the IP hash", async () => {
    respond({});
    await n8nNotifier.notify(row);
    expect(sentBody()).toEqual({ id: "1" });
  });

  it("throws on a failure status", async () => {
    respond({}, 500);
    await expect(n8nNotifier.notify(row)).rejects.toMatchObject({ code: "http_500" });
  });

  it("does nothing when no URL is set", async () => {
    setEnv({ N8N_INQUIRY_WEBHOOK_URL: "" });
    await n8nNotifier.notify(row);
    expect(http).not.toHaveBeenCalled();
  });
});

describe("Supabase store", () => {
  const record = { full_name: "Ada" } as NewInquiry;

  it("returns the stored row", async () => {
    respond({ id: "1" }, 201);
    expect(await supabaseInquiryStore.insert(record)).toEqual({
      status: "stored",
      row: { id: "1" },
    });
  });

  it("recognises a repeated idempotency key", async () => {
    respond({ code: "23505", message: "duplicate key" }, 409);
    expect(await supabaseInquiryStore.insert(record)).toEqual({ status: "duplicate" });
  });

  it("reports the database code only, because the message can quote the row", async () => {
    respond({ code: "23514", message: "bad row", details: "Failing row contains (Ada)" }, 400);
    await expect(supabaseInquiryStore.insert(record)).rejects.toThrow(/^db_23514$/);
  });

  it("looks up keys and counts recent inquiries", async () => {
    respond([{ id: "1" }]);
    expect(await supabaseInquiryStore.hasKey("key")).toBe(true);
    expect(await supabaseInquiryStore.countRecent("hash", new Date(0), 3)).toBe(1);
  });

  it("asks once and fails when the network is down", async () => {
    http.mockRejectedValue(new TypeError("fetch failed"));
    const calls = [
      () => supabaseInquiryStore.hasKey("key"),
      () => supabaseInquiryStore.countRecent("hash", new Date(0), 3),
      () => supabaseInquiryStore.listWaiting(new Date(0), 1),
      () => supabaseInquiryStore.deleteSpam(new Date(0)),
    ];
    for (const call of calls) {
      http.mockClear();
      await expect(call()).rejects.toMatchObject({ code: "db_unreachable" });
      expect(http).toHaveBeenCalledOnce();
    }
  });
});

describe("rate limiter", () => {
  it.each([
    [2, false],
    [3, true],
  ])("with %i inquiries in the last hour: limited = %s", async (count, limited) => {
    const countRecent = vi.fn(async () => count);
    const limiter = createStoreRateLimiter({ ...supabaseInquiryStore, countRecent });
    expect(await limiter.isLimited("hash")).toBe(limited);
    const [, since] = countRecent.mock.calls[0] as unknown as [string, Date];
    expect(Math.round((Date.now() - since.getTime()) / 60_000)).toBe(60);
  });
});

describe("missing configuration", () => {
  it("makes each provider fail with a clear code instead of calling out", async () => {
    setEnv(Object.fromEntries(Object.keys(ENV).map((name) => [name, ""])));
    const deps = createInquiryDeps({ info: vi.fn(), warn: vi.fn(), error: vi.fn() }, vi.fn());
    const notConfigured = { code: "not_configured" };
    await expect(
      deps.spamGuard.isHuman({ token: "t", ip: undefined, idempotencyKey: "k" }),
    ).rejects.toMatchObject(notConfigured);
    await expect(deps.store.hasKey("key")).rejects.toMatchObject(notConfigured);
    await expect(
      deps.email.send({ to: "a", subject: "", html: "", text: "", idempotencyKey: "k" }),
    ).rejects.toMatchObject(notConfigured);
    expect(http).not.toHaveBeenCalled();
  });
});
