// Preloaded into `next start` (NODE_OPTIONS) by playwright.inquiry.config.ts. On Netlify,
// the functions runtime runs each request inside the store that getContext() reads
// (@netlify/functions). `next start` does not, so this does the same with a fixed visitor.
import { AsyncLocalStorage } from "node:async_hooks";
import { Server } from "node:http";

const store = (globalThis[Symbol.for("@netlify/functions/request-context-store")] ??=
  new AsyncLocalStorage());
const context = { ip: "203.0.113.77", geo: { country: { code: "AE" } } };

const emit = Server.prototype.emit;
Server.prototype.emit = function (event, ...args) {
  return event === "request"
    ? store.run({ context }, () => emit.call(this, event, ...args))
    : emit.call(this, event, ...args);
};
