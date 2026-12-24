import { createHash } from "node:crypto";
import { describe, expect, it, vi } from "vitest";

import { POST } from "@/app/api/inquiry/route";

import {
  autoReplies,
  bodyOf,
  breakDatabase,
  db,
  deferred,
  inquiry,
  installHarness,
  loggedEvents,
  netlify,
  post,
  providers,
  runDeferred,
  setEnv,
  storedRows,
  teamEmails,
  TURNSTILE,
  VISITOR,
} from "./harness";

vi.mock("next/server", () => ({
  after: (task: () => Promise<void>) => deferred.push(task),
}));

vi.mock("@netlify/functions", () => ({
  getContext: () => {
    if (!netlify.context) throw new Error("outside Netlify");
    return netlify.context;
  },
}));

installHarness();

const submit = (overrides?: Record<string, unknown>, headers?: Record<string, string>) =>
  POST(post(inquiry(overrides), headers));

async function expectNothingHappened() {
  expect(await storedRows()).toEqual([]);
  expect(providers.emails).toEqual([]);
  expect(deferred).toEqual([]);
}

describe("a valid submission", () => {
  it("stores exactly one row, sends both emails and returns 200", async () => {
    netlify.context = { ip: VISITOR.ip, geo: { country: { code: "AE" } } };
    const response = await submit({
      company: "Example Logistics",
      inquiryType: "quotation",
      service: "rag-chatbots",
      budgetTimeline: "5000-15000",
      attribution: {
        utmSource: "outreach",
        utmMedium: "email",
        utmCampaign: "gcc-q1",
        utmContent: "variant-b",
        referrer: "https://mail.example/",
        landingPath: "/?utm_source=outreach",
      },
    });
    expect(response.status).toBe(200);
    expect(await bodyOf(response)).toEqual({ ok: true });
    expect(response.headers.get("cache-control")).toBe("no-store");

    const rows = await storedRows();
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      full_name: VISITOR.fullName,
      work_email: VISITOR.workEmail,
      company: "Example Logistics",
      inquiry_type: "quotation",
      service: "rag-chatbots",
      budget_timeline: "5000-15000",
      problem: VISITOR.problem,
      consent: true,
      utm_source: "outreach",
      utm_medium: "email",
      utm_campaign: "gcc-q1",
      utm_content: "variant-b",
      referrer: "https://mail.example/",
      landing_path: "/",
      country: "AE",
      user_agent: "integration-test",
      status: "new",
    });

    expect(teamEmails()).toHaveLength(1);
    expect(teamEmails()[0]).toMatchObject({
      from: "TRISYS <hello@trisys.example>",
      reply_to: VISITOR.workEmail,
      subject: "New inquiry: Ada Example · Example Logistics · $5,000–$15,000",
    });
    expect(teamEmails()[0]?.text).toContain("https://studio.example/editor");
    expect(autoReplies().map((mail) => mail.to)).toEqual([VISITOR.workEmail]);
  });

  it("stores the salted hash of the IP, never the IP", async () => {
    await submit();
    const [row] = await storedRows();
    const expected = createHash("sha256")
      .update(`${VISITOR.ip}placeholder-ip-hash-salt`)
      .digest("hex");
    expect(row?.ip_hash).toBe(expected);
    expect(JSON.stringify(row)).not.toContain(VISITOR.ip);
  });

  it("still succeeds when only the emails fail, because the lead is stored", async () => {
    providers.respondToEmail = async () => new Response(null, { status: 500 });
    expect((await submit()).status).toBe(200);
    expect(await storedRows()).toHaveLength(1);
    expect(loggedEvents()).toContainEqual(
      expect.objectContaining({ level: "error", event: "team_email_failed", reason: "http_500" }),
    );
  });
});

describe("invalid input", () => {
  it.each([
    ["fullName", "", "required"],
    ["workEmail", "not-an-email", "invalid"],
    ["company", "a".repeat(201), "too_long"],
    ["budgetTimeline", "1m", "invalid"],
    ["budgetTimeline", "15k-50k", "invalid"],
    ["inquiryType", "sales", "invalid"],
    ["service", "seo", "invalid"],
    ["problem", "Too short", "too_short"],
    ["consent", false, "required"],
    ["idempotencyKey", "123", "invalid"],
    ["turnstileToken", "", "required"],
  ])("returns 400 for %s and does nothing else", async (field, value, code) => {
    const response = await submit({ [field]: value });
    expect(response.status).toBe(400);
    expect(await bodyOf(response)).toMatchObject({
      ok: false,
      error: { code: "validation_failed", fieldErrors: { [field]: code } },
    });
    await expectNothingHappened();
  });

  it.each([
    ["malformed JSON", post("{"), 400],
    ["a plain form post", post("a=b", { "Content-Type": "text/plain" }), 415],
    ["an oversized body", post({ problem: "a".repeat(70_000) }), 413],
  ])("refuses %s", async (_name, request, status) => {
    const response = await POST(request);
    expect(response.status).toBe(status);
    expect(await bodyOf(response)).toMatchObject({ error: { code: "invalid_request" } });
    await expectNothingHappened();
  });
});

describe("spam protection", () => {
  it("answers a filled honeypot with a normal success, but does nothing", async () => {
    const response = await submit({ website_url: "https://spam.example" });
    expect(response.status).toBe(200);
    expect(await bodyOf(response)).toEqual({ ok: true });
    await expectNothingHappened();
  });

  it.each([
    ["an invalid token", TURNSTILE.fails],
    ["a spent token", TURNSTILE.alreadySpent],
  ])("rejects %s", async (_name, secret) => {
    setEnv({ TURNSTILE_SECRET_KEY: secret });
    const response = await submit();
    expect(response.status).toBe(403);
    expect(await bodyOf(response)).toMatchObject({ error: { code: "spam_check_failed" } });
    await expectNothingHappened();
  });

  it("does not let anyone through when the spam check is not configured", async () => {
    setEnv({ TURNSTILE_SECRET_KEY: "" });
    expect((await submit()).status).toBe(503);
    await expectNothingHappened();
  });
});

describe("rate limit", () => {
  it("refuses the 4th submission from one IP within an hour, and only that IP", async () => {
    for (let i = 0; i < 3; i++) expect((await submit()).status).toBe(200);
    const response = await submit();
    expect(response.status).toBe(429);
    expect(response.headers.get("retry-after")).toBe("3600");
    expect(await bodyOf(response)).toMatchObject({ error: { code: "rate_limited" } });
    expect(await storedRows()).toHaveLength(3);
    expect(teamEmails()).toHaveLength(3);

    // A header that the visitor controls must not open a new allowance.
    expect((await submit({}, { "X-Forwarded-For": "198.51.100.9" })).status).toBe(429);

    netlify.context = { ip: "198.51.100.9", geo: {} };
    expect((await submit()).status).toBe(200);
  });

  it("does not limit visitors whose address is unknown, and logs it", async () => {
    netlify.context = undefined;
    for (let i = 0; i < 4; i++) expect((await submit()).status).toBe(200);
    expect((await storedRows()).map((row) => row.ip_hash)).toEqual([null, null, null, null]);
    expect(loggedEvents()).toContainEqual(
      expect.objectContaining({ event: "rate_limit_unavailable", reason: "no_client_ip" }),
    );
  });

  it("forgets submissions older than an hour", async () => {
    for (let i = 0; i < 3; i++) await submit();
    const { error } = await db
      .from("inquiries")
      .update({ created_at: new Date(Date.now() - 61 * 60_000).toISOString() })
      .not("id", "is", null);
    expect(error).toBeNull();
    expect((await submit()).status).toBe(200);
  });
});

describe("idempotency", () => {
  it("answers a retry with the original success, even with a spent token", async () => {
    const body = inquiry();
    expect((await POST(post(body))).status).toBe(200);
    setEnv({ TURNSTILE_SECRET_KEY: TURNSTILE.alreadySpent });
    expect((await POST(post(body))).status).toBe(200);
    expect(await storedRows()).toHaveLength(1);
    expect(providers.emails).toHaveLength(2);
  });

  it("stores and emails a double click once", async () => {
    const body = inquiry();
    const responses = await Promise.all([POST(post(body)), POST(post(body)), POST(post(body))]);
    expect(responses.map((response) => response.status)).toEqual([200, 200, 200]);
    expect(await storedRows()).toHaveLength(1);
    expect(teamEmails()).toHaveLength(1);
    expect(autoReplies()).toHaveLength(1);
  });
});

describe("failure rules (ARD §5)", () => {
  it("emails the team with a flagged subject when the database is unreachable", async () => {
    breakDatabase();
    const response = await submit({ company: "Example Logistics" });
    expect(response.status).toBe(200);
    expect(await bodyOf(response)).toEqual({ ok: true });
    expect(teamEmails().map((mail) => mail.subject)).toEqual([
      "[DB WRITE FAILED] New inquiry: Ada Example · Example Logistics",
    ]);
    expect(teamEmails()[0]?.text).toContain(VISITOR.problem);
    expect(autoReplies()).toHaveLength(1);
    expect(loggedEvents()).toContainEqual(
      expect.objectContaining({ level: "warn", event: "rate_limit_unavailable" }),
    );
    expect(loggedEvents()).toContainEqual(
      expect.objectContaining({ level: "error", event: "inquiry_insert_failed" }),
    );
  });

  it("returns a safe 500 when the database and the email both fail", async () => {
    breakDatabase();
    providers.respondToEmail = async () => new Response(null, { status: 500 });
    const response = await submit();
    expect(response.status).toBe(500);
    const body = await bodyOf(response);
    expect(body).toMatchObject({ ok: false, error: { code: "server_error" } });
    expect(JSON.stringify(body)).toContain("hello@trisys.solutions");
    expect(JSON.stringify(body)).not.toMatch(/fetch|ECONN|supabase|resend|127\.0\.0\.1/i);
    // Nobody has the inquiry, so the prospect must not be told that we do.
    expect(autoReplies()).toEqual([]);
  });
});

describe("n8n webhook", () => {
  it("receives the stored row without the IP hash", async () => {
    await submit();
    await runDeferred();
    const [row] = await storedRows();
    expect(providers.webhooks).toHaveLength(1);
    expect(providers.webhooks[0]).toMatchObject({ id: row?.id, work_email: VISITOR.workEmail });
    expect(providers.webhooks[0]).not.toHaveProperty("ip_hash");
  });

  it.each([
    ["fails", async () => new Response(null, { status: 500 }), "http_500"],
    [
      "times out",
      (init: RequestInit) =>
        new Promise<Response>((_resolve, reject) => {
          init.signal?.addEventListener("abort", () => reject(init.signal?.reason));
        }),
      "TimeoutError",
    ],
  ])("leaves the response unaffected when it %s", async (_name, respond, reason) => {
    providers.respondToWebhook = respond;
    const response = await submit();
    expect(response.status).toBe(200);
    expect(providers.webhooks).toEqual([]); // Not even called before the response.
    await runDeferred();
    expect(providers.webhooks).toHaveLength(1);
    expect(loggedEvents()).toContainEqual(
      expect.objectContaining({ event: "inquiry_webhook_failed", reason }),
    );
  });
});
