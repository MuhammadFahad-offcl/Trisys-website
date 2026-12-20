import { createClient } from "@supabase/supabase-js";
import { describe, expect, it } from "vitest";

import { GET } from "@/app/api/cron/keepalive/route";
import type { Database } from "@/types/database";

import { breakDatabase, db, installHarness, setEnv, storedRows, supabase } from "./harness";

installHarness();

const row = {
  full_name: "Row Example",
  work_email: "row@prospect.example",
  problem: "A problem long enough for the check.",
  consent: true,
};
const PERMISSION_DENIED = "42501";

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

  it("queries the database when called with the secret", async () => {
    const response = await call("Bearer placeholder-cron-secret");
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true });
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
