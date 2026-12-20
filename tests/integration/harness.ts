import { createClient } from "@supabase/supabase-js";
import { randomUUID } from "node:crypto";
import { afterEach, beforeEach, expect, inject, vi } from "vitest";

import { resetServerEnvCache } from "@/server/env";
import { resetSupabaseAdmin } from "@/server/supabase-admin";
import type { InquiryResponse } from "@/types/api";
import type { Database } from "@/types/database";

/**
 * Runs the real route handlers against local Supabase and Cloudflare's live test
 * keys. Only Resend and n8n are replaced, at the HTTP layer.
 */

export const supabase = inject("supabase");
export const db = createClient<Database>(supabase.url, supabase.serviceRoleKey);

/** https://developers.cloudflare.com/turnstile/troubleshooting/testing/ */
export const TURNSTILE = {
  dummyToken: "XXXX.DUMMY.TOKEN.XXXX",
  passes: "1x0000000000000000000000000000000AA",
  fails: "2x0000000000000000000000000000000AA",
  alreadySpent: "3x0000000000000000000000000000000AA",
};

// Low-entropy fixtures, so the secret scan never mistakes them for credentials.
const ENV = {
  SUPABASE_URL: supabase.url,
  SUPABASE_SERVICE_ROLE_KEY: supabase.serviceRoleKey,
  SUPABASE_STUDIO_URL: "https://studio.example/editor",
  TURNSTILE_SECRET_KEY: TURNSTILE.passes,
  RESEND_API_KEY: "placeholder-resend-key",
  INQUIRY_NOTIFY_TO: "team@trisys.example",
  INQUIRY_FROM: "TRISYS <hello@trisys.example>",
  IP_HASH_SALT: "placeholder-ip-hash-salt",
  N8N_INQUIRY_WEBHOOK_URL: "https://n8n.example/webhook/inquiry",
  CRON_SECRET: "placeholder-cron-secret",
};

/** Change the environment for one test. */
export function setEnv(values: Partial<Record<keyof typeof ENV, string>>): void {
  for (const [name, value] of Object.entries(values)) vi.stubEnv(name, value);
  resetServerEnvCache();
  resetSupabaseAdmin();
}

/** Nothing listens on port 9, so every database call fails straight away. */
export const breakDatabase = () => setEnv({ SUPABASE_URL: "http://127.0.0.1:9" });

interface SentEmail {
  from: string;
  to: string;
  reply_to?: string;
  subject: string;
  html: string;
  text: string;
  headers: Headers;
}

type Responder = (init: RequestInit) => Promise<Response>;
const accept: Responder = async () => Response.json({ id: "fake" });

export const providers = {
  emails: [] as SentEmail[],
  webhooks: [] as Record<string, unknown>[],
  respondToEmail: accept,
  respondToWebhook: accept,
};
export const teamEmails = () =>
  providers.emails.filter((mail) => mail.to === ENV.INQUIRY_NOTIFY_TO);
export const autoReplies = () =>
  providers.emails.filter((mail) => mail.to !== ENV.INQUIRY_NOTIFY_TO);

const realFetch = globalThis.fetch;
const PASS_THROUGH = new Set(["127.0.0.1", "challenges.cloudflare.com"]);

const fakeFetch: typeof fetch = async (input, init = {}) => {
  const { hostname } = new URL(input instanceof Request ? input.url : input);
  if (hostname === "api.resend.com") {
    providers.emails.push({ ...JSON.parse(String(init.body)), headers: new Headers(init.headers) });
    return providers.respondToEmail(init);
  }
  if (hostname === "n8n.example") {
    providers.webhooks.push(JSON.parse(String(init.body)));
    return providers.respondToWebhook(init);
  }
  if (!PASS_THROUGH.has(hostname)) throw new Error(`Unexpected request to ${hostname}`);
  return realFetch(input, init);
};

/** Tasks handed to Next's `after()`, which needs a running server; see the mock in each file. */
export const deferred: (() => Promise<void>)[] = [];
export const runDeferred = () => Promise.all(deferred.splice(0).map((task) => task()));

/**
 * What Netlify reports about the visitor. Each test file mocks `@netlify/functions` with it.
 * Undefined means that the request did not come through Netlify.
 */
export const netlify = {
  context: undefined as { ip: string; geo: { country?: { code?: string } } } | undefined,
};

export const VISITOR = {
  ip: "203.0.113.77",
  fullName: "Ada Example",
  workEmail: "ada@prospect.example",
  problem: "We copy orders between two systems by hand every day.",
};

export const inquiry = (overrides: Record<string, unknown> = {}) => ({
  fullName: VISITOR.fullName,
  workEmail: VISITOR.workEmail,
  problem: VISITOR.problem,
  consent: true,
  website_url: "",
  turnstileToken: TURNSTILE.dummyToken,
  idempotencyKey: randomUUID(),
  ...overrides,
});

export const post = (body: unknown, headers: Record<string, string> = {}) =>
  new Request("http://localhost/api/inquiry", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "User-Agent": "integration-test",
      ...headers,
    },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });

export const bodyOf = async (response: Response) => (await response.json()) as InquiryResponse;

export async function storedRows() {
  const { data, error } = await db.from("inquiries").select().order("created_at");
  if (error) throw new Error(error.message);
  return data;
}

const logLines: string[] = [];
export const loggedEvents = () =>
  logLines.map(
    (line) => JSON.parse(line) as { level: string; event: string; reason?: string; count?: number },
  );

export function installHarness(): void {
  beforeEach(async () => {
    const { error } = await db.from("inquiries").delete().not("id", "is", null);
    if (error) throw new Error(error.message);
    providers.emails = [];
    providers.webhooks = [];
    providers.respondToEmail = accept;
    providers.respondToWebhook = accept;
    netlify.context = { ip: VISITOR.ip, geo: {} };
    deferred.length = 0;
    logLines.length = 0;
    vi.stubGlobal("fetch", fakeFetch);
    setEnv(ENV);
    for (const method of ["log", "info", "warn", "error", "debug"] as const) {
      vi.spyOn(console, method).mockImplementation((...args: unknown[]) => {
        logLines.push(args.map(String).join(" "));
      });
    }
  });

  // Checked after every test, so each success and failure path is covered.
  afterEach(() => {
    const output = logLines.join("\n");
    const secrets = [ENV.SUPABASE_SERVICE_ROLE_KEY, ENV.RESEND_API_KEY, ENV.IP_HASH_SALT];
    for (const forbidden of [
      ...secrets,
      ...[ENV.CRON_SECRET, ENV.TURNSTILE_SECRET_KEY, TURNSTILE.dummyToken],
      ...Object.values(VISITOR),
    ]) {
      expect(output, "logs must hold no secret, raw IP or personal data").not.toContain(forbidden);
    }
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });
}
