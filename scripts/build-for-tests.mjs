// Production build for Playwright and Lighthouse. NEXT_PUBLIC_ values are baked in at
// build time, so the tests need a build that has Cloudflare's always-passing test site
// key and a booking URL. Both are public dummies. Never deploy this build.
//
// With E2E_FLAGS=on it makes the second test build: everything that production ships
// switched off is switched on (case studies, consent banner, analytics, a phone number).
import { spawnSync } from "node:child_process";

// The impact section is off in production but on in both test builds, so its tests keep running.
const FLAGS =
  process.env.E2E_FLAGS === "on"
    ? {
        FEATURE_IMPACT: "true",
        FEATURE_CASE_STUDIES: "true",
        NEXT_PUBLIC_CONSENT_BANNER: "true",
        NEXT_PUBLIC_ANALYTICS_PROVIDER: "plausible",
        NEXT_PUBLIC_ANALYTICS_ID: "pa-e2e",
        // Reserved by Ofcom for fiction, so it never reaches anyone.
        TRISYS_PHONE: "+44 20 7946 0000",
      }
    : { FEATURE_IMPACT: "true", TRISYS_PHONE: "" };

const { status } = spawnSync("npm run build", {
  stdio: "inherit",
  shell: true,
  env: {
    ...process.env,
    // https://developers.cloudflare.com/turnstile/troubleshooting/testing/
    NEXT_PUBLIC_TURNSTILE_SITE_KEY: "1x00000000000000000000AA",
    NEXT_PUBLIC_BOOKING_URL: "https://cal.example/trisys",
    ...FLAGS,
  },
});
process.exit(status ?? 1);
