import "server-only";

/**
 * Structured JSON logs, one line per event (master prompt §2A).
 *
 * LogFields is a closed list on purpose. Adding a name, email, IP address, IP hash
 * or message here would put personal data in the logs (ARD §8.4).
 *
 * Error tracker hook: to add one (e.g. Sentry), forward `error` entries from `write`.
 * Needs an owner decision first.
 */
export interface LogFields {
  /** Short code from errorCode() or a fixed string. */
  reason?: string;
  stored?: boolean;
  teamEmail?: boolean;
  autoReply?: boolean;
  count?: number;
}

export type LogLevel = "info" | "warn" | "error";

export type Logger = Record<LogLevel, (event: string, fields?: LogFields) => void>;

const write = (level: LogLevel, line: string) => console[level](line);

export function createLogger(requestId: string): Logger {
  const log = (level: LogLevel) => (event: string, fields?: LogFields) =>
    write(
      level,
      JSON.stringify({ level, event, requestId, time: new Date().toISOString(), ...fields }),
    );
  return { info: log("info"), warn: log("warn"), error: log("error") };
}
