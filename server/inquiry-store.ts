import "server-only";

import type { InquiryRow, NewInquiry } from "@/types/inquiry";

import { databaseError, getSupabaseAdmin } from "./supabase-admin";

const READ_TIMEOUT_MS = 3000;
const WRITE_TIMEOUT_MS = 5000;
const UNIQUE_VIOLATION = "23505";

export type InsertResult = { status: "stored"; row: InquiryRow } | { status: "duplicate" };

/** Every method throws a ServiceError when the database cannot answer. */
export interface InquiryStore {
  insert(inquiry: NewInquiry): Promise<InsertResult>;
  /** True when an inquiry with this idempotency key is already stored. */
  hasKey(idempotencyKey: string): Promise<boolean>;
  /** Inquiries from one hashed IP since `since`, counted up to `limit`. */
  countRecent(ipHash: string, since: Date, limit: number): Promise<number>;
  /** Cheapest possible query, to keep a free-tier project awake. */
  ping(): Promise<void>;
}

// The library retries failed reads by default. The timeouts are the budget for the
// visitor's wait, so retries are off.
export const supabaseInquiryStore: InquiryStore = {
  async insert(inquiry) {
    const { data, error } = await getSupabaseAdmin()
      .from("inquiries")
      .insert(inquiry)
      .select()
      .abortSignal(AbortSignal.timeout(WRITE_TIMEOUT_MS))
      .single();
    if (error?.code === UNIQUE_VIOLATION) return { status: "duplicate" };
    if (error) throw databaseError(error);
    return { status: "stored", row: data };
  },

  async hasKey(idempotencyKey) {
    const { data, error } = await getSupabaseAdmin()
      .from("inquiries")
      .select("id")
      .eq("idempotency_key", idempotencyKey)
      .limit(1)
      .abortSignal(AbortSignal.timeout(READ_TIMEOUT_MS))
      .retry(false);
    if (error) throw databaseError(error);
    return data.length > 0;
  },

  async countRecent(ipHash, since, limit) {
    const { data, error } = await getSupabaseAdmin()
      .from("inquiries")
      .select("id")
      .eq("ip_hash", ipHash)
      .gte("created_at", since.toISOString())
      .limit(limit)
      .abortSignal(AbortSignal.timeout(READ_TIMEOUT_MS))
      .retry(false);
    if (error) throw databaseError(error);
    return data.length;
  },

  async ping() {
    const { error } = await getSupabaseAdmin()
      .from("inquiries")
      .select("id")
      .limit(1)
      .abortSignal(AbortSignal.timeout(WRITE_TIMEOUT_MS))
      .retry(false);
    if (error) throw databaseError(error);
  },
};
