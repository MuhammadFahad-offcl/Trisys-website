import "server-only";

import { getContext } from "@netlify/functions";
import { isIP } from "node:net";

/**
 * What the host knows about the visitor, from Netlify's documented `context` object
 * (docs.netlify.com/build/functions/api → Context, checked 20 Dec 2026). Netlify fills it from
 * the connection itself. Never fall back to `x-forwarded-for` or another request header: a
 * visitor can send any value there and so get around the rate limit.
 *
 * Everywhere else (`next start`, tests) there is no context and both answer undefined. The
 * rate limit is then skipped and logged (`no_client_ip`), because a shared bucket would
 * block every visitor after three inquiries.
 */
function netlifyContext(): ReturnType<typeof getContext> | undefined {
  try {
    return getContext();
  } catch {
    return undefined;
  }
}

export function getClientIp(): string | undefined {
  const ip = netlifyContext()?.ip;
  return ip && isIP(ip) ? ip : undefined;
}

/** ISO 3166 country code. Optional information: anything unexpected becomes undefined. */
export function getCountry(): string | undefined {
  const code: unknown = netlifyContext()?.geo?.country?.code;
  return typeof code === "string" && /^[A-Z]{2}$/.test(code) ? code : undefined;
}
