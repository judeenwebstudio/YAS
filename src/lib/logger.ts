type LogLevel = "info" | "warn" | "error";
type LogContext = Record<string, unknown>;
const sensitiveKey = /password|secret|token|authorization|cookie|signature|credential/i;

function sanitize(context: LogContext = {}) {
  return Object.fromEntries(Object.entries(context).map(([key, value]) => [
    key,
    sensitiveKey.test(key) ? "[REDACTED]" : value instanceof Error ? { name: value.name, message: value.message } : value,
  ]));
}

function write(level: LogLevel, event: string, context?: LogContext) {
  const entry = JSON.stringify({ timestamp: new Date().toISOString(), level, event, ...sanitize(context) });
  if (level === "error") console.error(entry);
  else if (level === "warn") console.warn(entry);
  else console.info(entry);
}

export const logger = {
  info: (event: string, context?: LogContext) => write("info", event, context),
  warn: (event: string, context?: LogContext) => write("warn", event, context),
  error: (event: string, context?: LogContext) => write("error", event, context),
};
