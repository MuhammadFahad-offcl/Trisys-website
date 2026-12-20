import { spawnSync } from "node:child_process";
import { parseEnv } from "node:util";
import type { TestProject } from "vitest/node";

export interface LocalSupabase {
  url: string;
  anonKey: string;
  publishableKey: string;
  serviceRoleKey: string;
}

declare module "vitest" {
  export interface ProvidedContext {
    supabase: LocalSupabase;
  }
}

/** Hands the running local stack's address and throwaway keys to the tests. */
export default function setup(project: TestProject): void {
  const status = spawnSync(process.execPath, ["scripts/supabase.mjs", "status", "-o", "env"], {
    encoding: "utf8",
  });
  const env = parseEnv(status.stdout);
  const read = (name: string) => {
    const value = env[name];
    if (!value) throw new Error("Local Supabase is not running. Start it with: npm run db:start");
    return value;
  };
  const url = read("API_URL");
  // These tests delete rows, so they must never reach a hosted project.
  if (new URL(url).hostname !== "127.0.0.1") throw new Error("Refusing to test a remote database");
  project.provide("supabase", {
    url,
    anonKey: read("ANON_KEY"),
    publishableKey: read("PUBLISHABLE_KEY"),
    serviceRoleKey: read("SERVICE_ROLE_KEY"),
  });
}
