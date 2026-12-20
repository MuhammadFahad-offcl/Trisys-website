// Preloaded into `next start` (NODE_OPTIONS) by scripts/load-test.mjs: every request the
// server makes goes to the stand-in services, whatever its address. Nothing can leave this
// machine, so a load test can never reach Supabase, Cloudflare or Resend.
const realFetch = globalThis.fetch;
const standIn = process.env.LOAD_TEST_SERVICES;
if (!standIn) throw new Error("LOAD_TEST_SERVICES is not set");

globalThis.fetch = (input, init) => {
  const url = new URL(input instanceof Request ? input.url : input);
  return realFetch(`${standIn}/${url.hostname}${url.pathname}${url.search}`, init);
};
