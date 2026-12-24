import { isAuthorizedCron } from "@/server/cron-auth";
import { autoReply, escapeHtml, teamNotification } from "@/server/email/templates";
import { errorCode, ServiceError } from "@/server/errors";
import { hashIp } from "@/server/ip-hash";
import { createLogger } from "@/server/logger";
import { readJson } from "@/server/read-json";
import type { InquiryRow, NewInquiry } from "@/types/inquiry";

describe("email templates", () => {
  const hostile = `<img src=x onerror="alert('1')">&`;
  const inquiry: NewInquiry = {
    full_name: `Ada\r\nBcc: victim@x.example ${hostile}`,
    work_email: "ada@prospect.example",
    company: hostile,
    problem: hostile,
    consent: true,
    utm_campaign: hostile,
    referrer: hostile,
    user_agent: hostile,
  };
  const stored = { ...inquiry, id: "row-1", created_at: "2026-12-20" } as InquiryRow;

  it("escapes every HTML special character", () => {
    expect(escapeHtml(hostile)).toBe(
      "&lt;img src=x onerror=&quot;alert(&#39;1&#39;)&quot;&gt;&amp;",
    );
  });

  it("escapes all submitted text in the team email", () => {
    const { html } = teamNotification({ inquiry, stored, studioUrl: undefined });
    expect(html).not.toContain("<img");
    expect(html.match(/&lt;img/g)).toHaveLength(6);
  });

  it("keeps the subject on one line", () => {
    const { subject } = teamNotification({ inquiry, stored, studioUrl: undefined });
    expect(subject).not.toMatch(/[\r\n]/);
    expect(subject).toMatch(/^New inquiry: Ada Bcc: victim/);
  });

  it("leaves out missing subject parts and links to Studio only for a stored row", () => {
    const plain = { ...inquiry, full_name: "Ada", company: null, budget_timeline: "unsure" };
    const studioUrl = "https://studio.example/editor";
    const saved = teamNotification({ inquiry: plain, stored, studioUrl });
    expect(saved.subject).toBe("New inquiry: Ada · Not sure yet — free audit");
    expect(saved.text).toContain(studioUrl);
    const unsaved = teamNotification({ inquiry: plain, stored: undefined, studioUrl });
    expect(unsaved.subject).toMatch(/^\[DB WRITE FAILED\] New inquiry: Ada/);
    expect(unsaved.text).not.toContain(studioUrl);
    expect(unsaved.html).toContain("did not confirm saving");
  });

  it("shows what the visitor wants help with, the service and the budget, old values included", () => {
    const rich = {
      ...inquiry,
      inquiry_type: "quotation",
      service: "ai-agents",
      budget_timeline: "5000-15000",
    };
    expect(teamNotification({ inquiry: rich, stored, studioUrl: undefined }).text).toContain(
      "Help with: Project quotation\nService: Autonomous ops & triage AI agents\nBudget: $5,000–$15,000",
    );
    for (const [budget_timeline, label] of [
      ["30k-60k-6w", "$30k–$60k · 4–6 weeks"],
      ["15k-50k", "$15k–$50k"],
    ] as const) {
      const old = { ...inquiry, budget_timeline };
      expect(teamNotification({ inquiry: old, stored, studioUrl: undefined }).text).toContain(
        `Budget: ${label}`,
      );
    }
  });

  it("adds the booking link to the auto-reply only when there is one", () => {
    const url = "https://cal.example/trisys?a=1&b=2";
    expect(autoReply(url).text).toContain(url);
    expect(autoReply(url).html).toContain('href="https://cal.example/trisys?a=1&amp;b=2"');
    expect(autoReply(undefined).html).not.toContain("<a ");
    expect(autoReply(undefined).text).not.toContain("Book a call");
  });
});

describe("visitor IP", () => {
  it("hashes SHA-256(IP + salt) as hex", () => {
    expect(hashIp("203.0.113.7", "salt")).toMatch(/^[0-9a-f]{64}$/);
    expect(hashIp("203.0.113.7", "salt")).not.toBe(hashIp("203.0.113.7", "other"));
  });
});

describe("logger", () => {
  it.each(["info", "warn", "error"] as const)("writes one JSON line at %s", (level) => {
    const line = vi.spyOn(console, level).mockImplementation(() => undefined);
    createLogger("request-1")[level]("something_happened", { reason: "code" });
    expect(JSON.parse(String(line.mock.calls[0]?.[0]))).toEqual({
      level,
      event: "something_happened",
      requestId: "request-1",
      time: expect.any(String) as string,
      reason: "code",
    });
  });

  it("describes errors by code or type, never by message", () => {
    expect(errorCode(new ServiceError("db_23514"))).toBe("db_23514");
    expect(errorCode(new TypeError("secret detail"))).toBe("TypeError");
    expect(errorCode("secret detail")).toBe("unknown");
  });
});

describe("readJson", () => {
  const request = (body: string | undefined, type = "application/json; charset=utf-8") =>
    new Request("http://localhost/", {
      method: "POST",
      headers: { "Content-Type": type },
      ...(body !== undefined && { body }),
    });

  it("parses JSON, including text split across chunks", async () => {
    const value = { text: "é😀".repeat(50) };
    expect(await readJson(request(JSON.stringify(value)), 1000)).toEqual({ ok: true, value });
  });

  it.each([
    ["another content type", request("{}", "text/plain"), 415],
    ["an empty body", request(undefined), 400],
    ["malformed JSON", request("{"), 400],
    ["more than the limit", request(JSON.stringify("a".repeat(1000))), 413],
  ])("refuses %s", async (_name, req, status) => {
    expect(await readJson(req, 1000)).toEqual({ ok: false, status });
  });
});

describe("isAuthorizedCron", () => {
  const request = (authorization?: string) =>
    new Request("http://localhost/", {
      headers: authorization ? { Authorization: authorization } : {},
    });

  it.each([
    ["Bearer right", "right", true],
    ["Bearer wrong", "right", false],
    ["right", "right", false],
    [undefined, "right", false],
    ["Bearer undefined", undefined, false],
  ])("header %j with secret %j: %s", (header, secret, expected) => {
    expect(isAuthorizedCron(request(header), secret)).toBe(expected);
  });
});
