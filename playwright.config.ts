import { defineConfig, devices } from "@playwright/test";

const PORT = Number(process.env.E2E_PORT ?? 3100);
const isCI = Boolean(process.env.CI);
/** Feature flags are baked in at build time, so the flagged build has its own suite. */
const caseStudiesBuild = process.env.FEATURE_CASE_STUDIES === "true";

/**
 * Optional remote browsers (see scripts/e2e-docker.mjs). On Windows machines with
 * Smart App Control on, Playwright's patched Firefox/WebKit builds are blocked
 * from loading, so they run inside the official Playwright Docker image instead.
 * `<loopback>` lets those browsers reach the app on this machine's localhost.
 */
const remoteWsEndpoint = process.env.PW_REMOTE_WS_ENDPOINT;
const connectOptions = remoteWsEndpoint
  ? { wsEndpoint: remoteWsEndpoint, exposeNetwork: "<loopback>" }
  : undefined;

/**
 * E2E runs against a production build (`npm run build` first), because that is
 * what visitors get: static prerendered pages served by `next start`.
 */
export default defineConfig({
  testDir: caseStudiesBuild ? "tests/e2e-case-studies" : "tests/e2e",
  fullyParallel: true,
  forbidOnly: isCI,
  retries: 0,
  // Waits only; assertions are unchanged. Gives slow or busy machines room (local Docker runs 3 browsers at once).
  expect: { timeout: 10_000 },
  // Docker-hosted browsers share one container and render in software: more than 3 at
  // once drops them below 10 fps, and animation tests then measure the machine.
  workers: isCI ? 2 : remoteWsEndpoint ? 3 : undefined,
  reporter: isCI ? [["github"], ["html", { open: "never" }]] : [["list"]],
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: "retain-on-failure",
    ...(connectOptions ? { connectOptions } : {}),
  },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
    { name: "firefox", use: { ...devices["Desktop Firefox"] } },
    { name: "webkit", use: { ...devices["Desktop Safari"] } },
  ],
  webServer: {
    command: `npm run start -- -p ${PORT}`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: !isCI,
    timeout: 120_000,
    // Blank beats .env.local, so e2e runs never touch a real service.
    env: {
      SUPABASE_URL: "",
      SUPABASE_SERVICE_ROLE_KEY: "",
      TURNSTILE_SECRET_KEY: "",
      RESEND_API_KEY: "",
      N8N_INQUIRY_WEBHOOK_URL: "",
      CRON_SECRET: "",
    },
  },
});
