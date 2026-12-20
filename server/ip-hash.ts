import "server-only";

import { createHash } from "node:crypto";

/** SHA-256(IP + server-side salt), hex (ARD §7). The raw address is never stored. */
export const hashIp = (ip: string, salt: string): string =>
  createHash("sha256").update(`${ip}${salt}`).digest("hex");
