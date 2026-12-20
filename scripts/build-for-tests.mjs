// Production build for Playwright and Lighthouse. NEXT_PUBLIC_ values are baked in at
// build time, so the tests need a build that has Cloudflare's always-passing test site
// key and a booking URL. Both are public dummies. Never deploy this build.
import { spawnSync } from "node:child_process";

const { status } = spawnSync("npm run build", {
  stdio: "inherit",
  shell: true,
  env: {
    ...process.env,
    // https://developers.cloudflare.com/turnstile/troubleshooting/testing/
    NEXT_PUBLIC_TURNSTILE_SITE_KEY: "1x00000000000000000000AA",
    NEXT_PUBLIC_BOOKING_URL: "https://cal.example/trisys",
  },
});
process.exit(status ?? 1);
