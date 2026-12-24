import { createClient } from "@supabase/supabase-js";
import { describe, expect, it } from "vitest";

import { GET } from "@/app/api/cron/keepalive/route";
import { budgetLabels, legacyBudgetLabels } from "@/content/site";
import { BUDGET_RANGES } from "@/lib/schema";
import type { Database } from "@/types/database";

import {
  breakDatabase,
  db,
  installHarness,
  loggedEvents,
  providers,
  setEnv,
  storedRows,
  supabase,
} from "./harness";

installHarness();

const row = {
  full_name: "Row Example",
  work_email: "row@prospect.example",
  problem: "A problem long enough for the check.",
  consent: true,
};
const PERMISSION_DENIED = "42501";
const CHECK_VIOLATION = "23514";

describe("budget values (migration 0004)", () => {
  it.each([...BUDGET_RANGES, ...Object.keys(legacyBudgetLabels)])("accepts %s", async (value) => {
    const { error } = await db.from("inquiries").insert({ ...row, budget_timeline: value });
    expect(error).toBeNull();
  });

  it("refuses anything else", async () => {
    const { error } = await db.from("inquiries").insert({ ...row, budget_timeline: "1m" });
    expect(error?.code).toBe(CHECK_VIOLATION);
  });

  it("covers every value the form offers", () => {
    expect(Object.keys(budgetLabels).sort()).toEqual([...BUDGET_RANGES].sort());
  });
});

describe("public keys have no access to inquiries (RLS and grants)", () => {
  describe.each([
    ["anon", supabase.anonKey],
    ["publishable", supabase.publishableKey],
  ])("%s key", (_name, key) => {
    const client = createClient<Database>(supabase.url, key);

    it("cannot select", async () => {
      expect((await db.from("inquiries").insert(row)).error).toBeNull();
      const { data, error } = await client.from("inquiries").select();
      expect(error?.code).toBe(PERMISSION_DENIED);
      expect(data).toBeNull();
    });

    it("cannot insert", async () => {
      const { error } = await client.from("inquiries").insert(row);
      expect(error?.code).toBe(PERMISSION_DENIED);
      expect(await storedRows()).toEqual([]);
    });

    it("cannot update or delete", async () => {
      await db.from("inquiries").insert(row);
      const updated = await client.from("inquiries").update({ notes: "x" }).eq("consent", true);
      const deleted = await client.from("inquiries").delete().eq("consent", true);
      expect([updated.error?.code, deleted.error?.code]).toEqual([
        PERMISSION_DENIED,
        PERMISSION_DENIED,
      ]);
      expect(await storedRows()).toHaveLength(1);
    });
  });
});

describe("GET /api/cron/keepalive", () => {
  const call = (authorization?: string) =>
    GET(
      new Request("http://localhost/api/cron/keepalive", {
        headers: authorization ? { Authorization: authorization } : {},
      }),
    );

  const run = () => call("Bearer placeholder-cron-secret");
  const store = async (
    rows: { name: string; hours: number; status?: "new" | "spam" | "contacted" }[],
  ) => {
    const { error } = await db.from("inquiries").insert(
      rows.map(({ name, hours, status = "new" }) => ({
        ...row,
        full_name: name,
        created_at: new Date(Date.now() - hours * 3_600_000).toISOString(),
        status,
      })),
    );
    expect(error).toBeNull();
  };

  it("succeeds without an email when nothing needs attention", async () => {
    const response = await run();
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true });
    expect(providers.emails).toEqual([]);
  });

  it("deletes spam older than 30 days and nothing else", async () => {
    const day = 24;
    await store([
      { name: "Old spam", hours: 31 * day, status: "spam" },
      { name: "Recent spam", hours: 29 * day, status: "spam" },
      { name: "Old lead", hours: 400 * day, status: "contacted" },
    ]);
    expect((await run()).status).toBe(200);
    expect((await storedRows()).map((stored) => stored.full_name)).toEqual([
      "Old lead",
      "Recent spam",
    ]);
    expect(loggedEvents()).toContainEqual(
      expect.objectContaining({ event: "spam_cleanup_done", count: 1 }),
    );
  });

  it("emails the team the inquiries that are still new after 24 hours", async () => {
    await store([
      { name: "Waiting Second", hours: 25 },
      { name: "Waiting First", hours: 72 },
      { name: "Just Arrived", hours: 23 },
      { name: "Already Handled", hours: 72, status: "contacted" },
    ]);
    expect((await run()).status).toBe(200);
    expect(providers.emails).toHaveLength(1);
    const [mail] = providers.emails;
    expect(mail).toMatchObject({
      to: "team@trisys.example",
      subject: "[ACTION NEEDED] 2 inquiries are waiting for a reply",
    });
    expect(mail?.text).toMatch(/Waiting First · row@prospect\.example\n.*Waiting Second/);
    expect(mail?.text).not.toMatch(/Just Arrived|Already Handled/);
    expect(mail?.text).toContain("https://studio.example/editor");
    // Reminding changes nothing: the team sets the status.
    expect((await storedRows()).filter((stored) => stored.status === "new")).toHaveLength(3);
  });

  it("reports a reminder that could not be sent, so the daily workflow fails", async () => {
    await store([{ name: "Waiting First", hours: 25 }]);
    providers.respondToEmail = async () => new Response(null, { status: 500 });
    expect((await run()).status).toBe(503);
    expect(loggedEvents()).toContainEqual(
      expect.objectContaining({ level: "warn", event: "inquiries_waiting", count: 1 }),
    );
    expect(loggedEvents()).toContainEqual(
      expect.objectContaining({ event: "waiting_check_failed", reason: "http_500" }),
    );
  });

  it.each([undefined, "Bearer wrong", "placeholder-cron-secret", "Bearer "])(
    "refuses authorization %j",
    async (authorization) => {
      expect((await call(authorization)).status).toBe(401);
    },
  );

  it("refuses everyone when no secret is configured", async () => {
    setEnv({ CRON_SECRET: "" });
    expect((await call("Bearer undefined")).status).toBe(401);
    expect((await call("Bearer ")).status).toBe(401);
  });

  it("reports an unreachable database", async () => {
    breakDatabase();
    expect((await call("Bearer placeholder-cron-secret")).status).toBe(503);
  });
});
