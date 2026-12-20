import "server-only";

/**
 * Failure of an external service. Carries a short machine code only: provider
 * messages can quote the submitted data (Postgres prints the failing row), so they
 * must never travel towards the logs.
 */
export class ServiceError extends Error {
  constructor(readonly code: string) {
    super(code);
    this.name = "ServiceError";
  }
}

/** Log-safe description of anything thrown. Never the message. */
export function errorCode(error: unknown): string {
  if (error instanceof ServiceError) return error.code;
  return error instanceof Error ? error.name : "unknown";
}
