import "server-only";

import { getServerEnv } from "@/server/env";

export interface ContactPhone {
  /** As written in TRISYS_PHONE. */
  display: string;
  /** Tap to call. */
  tel: string;
  /** Opens a WhatsApp chat with the number. */
  whatsapp: string;
}

/**
 * The business number, or undefined while TRISYS_PHONE is empty. Read on the server at
 * build time like the feature flags, so a change takes effect with the next deploy.
 */
export function getContactPhone(): ContactPhone | undefined {
  const display = getServerEnv().TRISYS_PHONE;
  if (display === undefined) return undefined;
  const digits = display.replace(/\D/g, "");
  return { display, tel: `tel:+${digits}`, whatsapp: `https://wa.me/${digits}` };
}
