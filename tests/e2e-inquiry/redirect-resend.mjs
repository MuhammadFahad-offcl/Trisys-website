// Preloaded into `next start` (NODE_OPTIONS) by playwright.inquiry.config.ts: calls to
// Resend go to the local mailbox instead, so no test can ever send a real email.
const realFetch = globalThis.fetch;

globalThis.fetch = (input, init) => {
  const { hostname } = new URL(input instanceof Request ? input.url : input);
  return hostname === "api.resend.com"
    ? realFetch(process.env.MAILBOX_URL, init)
    : realFetch(input, init);
};
