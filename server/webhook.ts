import "server-only";

import type { InquiryRow } from "@/types/inquiry";

import { getServerEnv } from "./env";
import { ServiceError } from "./errors";

const TIMEOUT_MS = 2000;

/** Tells another system about a stored inquiry. Does nothing when not configured. */
export interface InquiryNotifier {
  notify(row: InquiryRow): Promise<void>;
}

/** n8n webhook (ARD §6.3): the stored row without the IP hash. */
export const n8nNotifier: InquiryNotifier = {
  async notify(row) {
    const url = getServerEnv().N8N_INQUIRY_WEBHOOK_URL;
    if (!url) return;
    const payload: Partial<InquiryRow> = { ...row };
    delete payload.ip_hash;
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!response.ok) throw new ServiceError(`http_${response.status}`);
  },
};
