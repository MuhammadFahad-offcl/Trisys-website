// Full-flow test of the inquiry form (tests/e2e-inquiry): real browser → production
// server → Cloudflare's test keys → local Supabase, with only Resend replaced.
// Needs `npm run db:start` and `npm run build:test`. CI uses its own browsers; elsewhere
// they run in Docker (scripts/e2e-docker.mjs).
//
// Usage: node scripts/e2e-inquiry.mjs [extra playwright args]
import { spawnSync } from "node:child_process";
import { parseEnv } from "node:util";

const status = spawnSync(process.execPath, ["scripts/supabase.mjs", "status", "-o", "env"], {
  encoding: "utf8",
});
const local = parseEnv(status.stdout);
if (!local.API_URL || !local.SERVICE_ROLE_KEY) {
  console.error("Local Supabase is not running. Start it with: npm run db:start");
  process.exit(1);
}
// These tests delete rows, so they must never reach a hosted project.
if (new URL(local.API_URL).hostname !== "127.0.0.1") {
  console.error("Refusing to test a remote database");
  process.exit(1);
}

const args = ["-c", "playwright.inquiry.config.ts", ...process.argv.slice(2)]
  .map((arg) => JSON.stringify(arg))
  .join(" ");
const runner = process.env.CI ? "npx playwright test" : "node scripts/e2e-docker.mjs";
const result = spawnSync(`${runner} ${args}`, {
  stdio: "inherit",
  shell: true,
  env: {
    ...process.env,
    SUPABASE_URL: local.API_URL,
    SUPABASE_SERVICE_ROLE_KEY: local.SERVICE_ROLE_KEY,
  },
});
process.exit(result.status ?? 1);
