// Load test of the production build on this machine (docs/LOAD_TEST.md). Needs a build:
// `npm run build:test`. It starts the server itself and takes no address on purpose: run
// against Netlify, it would use up the monthly credits and take the site offline.
//
// Usage: node scripts/load-test.mjs [visitors=10000]
import autocannon from "autocannon";
import { randomUUID } from "node:crypto";
import { cpus, totalmem } from "node:os";

import { DELAYS, startServices } from "./load-test/services.mjs";
import { serveBuild } from "./serve-build.mjs";

const VISITORS = Number(process.argv[2] ?? 10_000);
const AT_ONCE = 500;
const INQUIRIES_PER_SECOND = 50;
const SECONDS = 60;
const BURSTS = 20;
const TARGET_P95_MS = 800;

const percentile = (sorted, p) =>
  Math.round(sorted[Math.max(0, Math.ceil((p / 100) * sorted.length) - 1)] ?? NaN);

/** Prints one result. `answers` are { status, ms }; status 0 means no answer. */
function print(answers, seconds) {
  const times = answers.map(({ ms }) => ms).sort((a, b) => a - b);
  const statuses = {};
  for (const { status } of answers) statuses[status] = (statuses[status] ?? 0) + 1;
  console.table({
    requests: answers.length,
    "per second": Math.round(answers.length / seconds),
    "p50 ms": percentile(times, 50),
    "p95 ms": percentile(times, 95),
    "p99 ms": percentile(times, 99),
    "max ms": percentile(times, 100),
    statuses: JSON.stringify(statuses),
  });
  return {
    p95: percentile(times, 95),
    failed: answers.filter(({ status }) => status !== 200).length,
  };
}

/** Visitors who each load every file, `AT_ONCE` at a time. */
async function loadHomePage(url, files) {
  const answers = [];
  let bytes = 0;
  const started = performance.now();
  const run = autocannon({
    url,
    connections: AT_ONCE,
    amount: VISITORS * files.length,
    timeout: 30,
    requests: files.map((path) => ({ path, headers: { "accept-encoding": "br, gzip" } })),
  });
  run.on("response", (_client, status, size, ms) => {
    answers.push({ status, ms });
    bytes += size;
  });
  const { errors } = await run;
  const seconds = (performance.now() - started) / 1000;
  const { failed } = print(answers, seconds);
  console.log(
    `${seconds.toFixed(0)} s, ${(bytes / 2 ** 20).toFixed(0)} MB, ${(bytes / 1024 / VISITORS).toFixed(0)} KB per visitor, ${errors} without an answer`,
  );
  return failed + errors;
}

/**
 * Sends inquiries at the given moments (milliseconds from now), whether or not earlier
 * ones have been answered. autocannon cannot do this: it sends a second's worth at once.
 */
async function sendInquiries(url, moments) {
  const sent = [];
  const started = performance.now();
  for (const moment of moments) {
    const early = started + moment - performance.now();
    if (early > 0) await new Promise((resolve) => setTimeout(resolve, early));
    sent.push(sendInquiry(url));
  }
  return print(await Promise.all(sent), moments.at(-1) / 1000);
}

async function sendInquiry(url) {
  const started = performance.now();
  const status = await fetch(`${url}/api/inquiry`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: inquiry(),
    signal: AbortSignal.timeout(30_000),
  })
    .then(async (response) => {
      await response.arrayBuffer();
      return response.status;
    })
    .catch(() => 0);
  return { status, ms: performance.now() - started };
}

/** Independent visitors: random gaps that average to the wanted rate. */
function randomMoments() {
  let moment = 0;
  return Array.from({ length: INQUIRIES_PER_SECOND * SECONDS }, () => {
    moment += (-Math.log(1 - Math.random()) * 1000) / INQUIRIES_PER_SECOND;
    return moment;
  });
}

/** The harsher pattern: a whole second's inquiries at the same instant. */
const burstMoments = () =>
  Array.from(
    { length: INQUIRIES_PER_SECOND * BURSTS },
    (_, index) => Math.floor(index / INQUIRIES_PER_SECOND) * 1000,
  );

/** The page and the files a modern browser loads with it, before any scrolling. */
async function filesOfHomePage(url) {
  const response = await fetch(url);
  const html = await response.text();
  const scripts = [...html.matchAll(/<script\b[^>]*\bsrc="(\/[^"]+)"[^>]*>/g)]
    .filter(([tag]) => !/\bnoModule\b/i.test(tag))
    .map(([, src]) => src);
  // Browsers take the SVG icon and leave favicon.ico.
  const styles = [...html.matchAll(/<link\b[^>]*>/g)]
    .filter(([tag]) => /rel="stylesheet"|type="image\/svg/.test(tag))
    .flatMap(([tag]) => /\bhref="(\/[^"]+)"/.exec(tag)?.[1] ?? []);
  // Next.js announces the fonts in a header.
  const fonts = [...(response.headers.get("link") ?? "").matchAll(/<(\/[^>]+\.woff2)>/g)].map(
    ([, font]) => font,
  );
  return ["/", ...new Set([...scripts, ...styles, ...fonts])];
}

const inquiry = () =>
  JSON.stringify({
    fullName: "Load Test",
    workEmail: "load-test@company.example",
    company: "Example Ltd",
    budgetTimeline: "unsure",
    problem: "This is a load test on a local machine with stand-in services.",
    consent: true,
    turnstileToken: "load-test",
    // A new key each time, or every inquiry after the first is taken for a retry.
    idempotencyKey: randomUUID(),
  });

const services = await startServices();
const preload = ["./scripts/load-test/redirect-all.mjs", "./tests/e2e-inquiry/netlify-context.mjs"];
const server = await serveBuild(3400, {
  NODE_OPTIONS: preload.map((file) => `--import ${file}`).join(" "),
  LOAD_TEST_SERVICES: services.url,
  SUPABASE_URL: "https://database.example",
  SUPABASE_SERVICE_ROLE_KEY: "placeholder-service-role",
  TURNSTILE_SECRET_KEY: "placeholder-turnstile",
  RESEND_API_KEY: "placeholder-resend-key",
  INQUIRY_NOTIFY_TO: "team@trisys.example",
  INQUIRY_FROM: "TRISYS <hello@trisys.example>",
  IP_HASH_SALT: "placeholder-ip-hash-salt",
  N8N_INQUIRY_WEBHOOK_URL: "",
  CRON_SECRET: "",
});

const failures = [];
try {
  console.log(
    `${cpus()[0].model.trim()}, ${cpus().length} threads, ${Math.round(totalmem() / 2 ** 30)} GB, Node.js ${process.version}`,
  );
  const files = await filesOfHomePage(server.url);
  console.log(
    `\nHome page: ${VISITORS} visitors, ${AT_ONCE} at once, ${files.length} requests each`,
  );
  const lost = await loadHomePage(server.url, files);
  if (lost > 0) failures.push(`${lost} requests for the home page failed`);

  console.log(
    `\n/api/inquiry: ${INQUIRIES_PER_SECOND} a second for ${SECONDS} s, at random moments`,
  );
  console.log(`Delays of the stand-in services in ms: ${JSON.stringify(DELAYS)}`);
  await Promise.all(Array.from({ length: 5 }, () => sendInquiry(server.url)));
  const steady = await sendInquiries(server.url, randomMoments());
  if (steady.p95 > TARGET_P95_MS) failures.push(`API p95 is over ${TARGET_P95_MS} ms`);

  console.log(
    `\n/api/inquiry: ${INQUIRIES_PER_SECOND} at the same instant, ${BURSTS} times (no target)`,
  );
  const bursts = await sendInquiries(server.url, burstMoments());
  if (steady.failed + bursts.failed > 0) {
    failures.push(`${steady.failed + bursts.failed} inquiries failed`);
  }

  console.log(`Received by the stand-ins: ${JSON.stringify(services.counts)}`);
  const expected = 5 + INQUIRIES_PER_SECOND * (SECONDS + BURSTS);
  if (services.counts.inserts !== expected || services.counts.emails !== expected * 2) {
    failures.push(`not every one of the ${expected} inquiries was stored once and emailed twice`);
  }
  if (services.counts.unexpected > 0) failures.push("the server called an unknown service");
  // Every log line of the server that is not routine.
  const warnings = server.log.join("").match(/"level":"(warn|error)"[^\n]*/g) ?? [];
  if (warnings.length > 0) failures.push(`${warnings.length} warnings, first: ${warnings[0]}`);
} finally {
  server.stop();
  services.stop();
}

for (const failure of failures) console.error(`FAIL  ${failure}`);
console.log(failures.length === 0 ? "\nAll targets met." : "");
process.exit(failures.length === 0 ? 0 : 1);
