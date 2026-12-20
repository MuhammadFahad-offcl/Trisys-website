import "server-only";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/types/database";

import { getServerEnv } from "./env";
import { ServiceError } from "./errors";

export type SupabaseAdmin = SupabaseClient<Database>;

let cached: SupabaseAdmin | undefined;

/**
 * Service-role client: bypasses RLS, so server only. It talks HTTP to PostgREST and is
 * created once per function instance, so traffic spikes cannot exhaust Postgres connections.
 */
export function getSupabaseAdmin(): SupabaseAdmin {
  if (cached) return cached;
  const { SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY } = getServerEnv();
  if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) throw new ServiceError("not_configured");
  cached = createClient<Database>(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  return cached;
}

/** Test helper: forget the client so the next call reads the environment again. */
export function resetSupabaseAdmin(): void {
  cached = undefined;
}

/** Turns a PostgREST error into a log-safe one. Network failures carry no code. */
export const databaseError = (error: { code?: string }): ServiceError =>
  new ServiceError(error.code ? `db_${error.code}` : "db_unreachable");
