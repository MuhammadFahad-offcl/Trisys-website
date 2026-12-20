import { defineConfig } from "@playwright/test";

import base from "./playwright.config";
import { MAILBOX_PORT, MAILBOX_URL } from "./tests/e2e-inquiry/mailbox";

const PORT = Number(process.env.E2E_INQUIRY_PORT ?? 3110);

/** Full-flow suite. Started by scripts/e2e-inquiry.mjs, which supplies the local database. */
export default defineConfig({
  ...base,
  testDir: "tests/e2e-inquiry",
  // The tests share one database and one mailbox.
  fullyParallel: false,
  workers: 1,
  // One test sends four inquiries, each with a real Turnstile check.
  timeout: 120_000,
  use: { ...base.use, baseURL: `http://localhost:${PORT}` },
  webServer: [
    {
      command: `node tests/e2e-inquiry/mailbox-server.mjs ${MAILBOX_PORT}`,
      url: MAILBOX_URL,
    },
    {
      command: `npm run start -- -p ${PORT}`,
      url: `http://localhost:${PORT}`,
      timeout: 120_000,
      // SUPABASE_URL and its key are inherited from the script. Low-entropy fixtures,
      // so the secret scan never mistakes them for credentials.
      env: {
        NODE_OPTIONS:
          "--import ./tests/e2e-inquiry/redirect-resend.mjs --import ./tests/e2e-inquiry/netlify-context.mjs",
        MAILBOX_URL,
        TURNSTILE_SECRET_KEY: "1x0000000000000000000000000000000AA",
        RESEND_API_KEY: "placeholder-resend-key",
        INQUIRY_NOTIFY_TO: "team@trisys.example",
        INQUIRY_FROM: "TRISYS <hello@trisys.example>",
        IP_HASH_SALT: "placeholder-ip-hash-salt",
        N8N_INQUIRY_WEBHOOK_URL: "",
        CRON_SECRET: "",
      },
    },
  ],
});
