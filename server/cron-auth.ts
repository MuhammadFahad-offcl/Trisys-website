import "server-only";

import { createHash, timingSafeEqual } from "node:crypto";

const digest = (value: string) => createHash("sha256").update(value).digest();

/**
 * The daily GitHub workflow sends `Authorization: Bearer <CRON_SECRET>`. Compared in constant time.
 * Without a configured secret every request is refused.
 */
export function isAuthorizedCron(request: Request, secret: string | undefined): boolean {
  const header = request.headers.get("authorization");
  if (!secret || !header) return false;
  return timingSafeEqual(digest(header), digest(`Bearer ${secret}`));
}
