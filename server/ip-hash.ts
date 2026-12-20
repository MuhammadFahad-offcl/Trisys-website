import "server-only";

import { createHash } from "node:crypto";

/** SHA-256(IP + server-side salt), hex (ARD §7). The raw address is never stored. */
export const hashIp = (ip: string, salt: string): string =>
  createHash("sha256").update(`${ip}${salt}`).digest("hex");

/**
 * Visitor address. Vercel overwrites x-forwarded-for, so it cannot be spoofed there;
 * on another host, check that its proxy does the same.
 */
export function clientIp(headers: Headers): string | undefined {
  const forwarded = headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || headers.get("x-real-ip")?.trim() || undefined;
}
