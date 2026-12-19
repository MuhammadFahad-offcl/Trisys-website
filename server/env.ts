import "server-only";

import {
  formatEnvErrors,
  shouldRequireAllEnv,
  validateEnv,
  type EnvSource,
  type ServerEnv,
} from "@/lib/env-schema";

let cached: ServerEnv | undefined;

/**
 * Validated server environment, parsed once per function instance.
 * `next.config.ts` already validated the same values at build time; this guards
 * against a runtime environment that differs from the build environment.
 */
export function getServerEnv(source: EnvSource = process.env): ServerEnv {
  if (cached && source === process.env) return cached;
  const result = validateEnv(source, { requireAll: shouldRequireAllEnv(source) });
  if (!result.ok) throw new Error(formatEnvErrors(result.errors));
  if (source === process.env) cached = result.server;
  return result.server;
}

/** Test helper: forget the cached value. */
export function resetServerEnvCache(): void {
  cached = undefined;
}
