/**
 * Structured Logger
 * Using pino for structured JSON logging
 */

import pino from "pino";

const isDev = process.env.NODE_ENV === "development";

// Create base logger
const logger = pino({
  level: process.env.LOG_LEVEL || (isDev ? "debug" : "info"),
  ...(isDev
    ? {
        transport: {
          target: "pino-pretty",
          options: {
            colorize: true,
            ignore: "pid,hostname",
            translateTime: "SYS:standard",
          },
        },
      }
    : {}),
  // Redact sensitive fields
  redact: {
    paths: [
      "password",
      "token",
      "secret",
      "api_key",
      "apiKey",
      "authorization",
      "Authorization",
      "cookie",
      "Cookie",
      "stripe_webhook_secret",
      "*.password",
      "*.token",
      "*.secret",
    ],
    censor: "[REDACTED]",
  },
  // Base context
  base: {
    env: process.env.NODE_ENV,
    app: "e-invoicing-copilot",
  },
});

// Type-safe child logger factory
export function createLogger(context: Record<string, unknown>) {
  return logger.child(context);
}

// Export default logger
export default logger;

// Convenience loggers for common contexts
export const apiLogger = createLogger({ module: "api" });
export const authLogger = createLogger({ module: "auth" });
export const billingLogger = createLogger({ module: "billing" });
export const jobLogger = createLogger({ module: "jobs" });
export const validationLogger = createLogger({ module: "validation" });
export const exportLogger = createLogger({ module: "export" });
export const connectorLogger = createLogger({ module: "connector" });

// Request logging helper
export function logRequest(
  req: {
    method?: string;
    url?: string;
    headers?: Record<string, string | string[] | undefined>;
  },
  context?: Record<string, unknown>
) {
  const safeHeaders = req.headers
    ? {
        "user-agent": req.headers["user-agent"],
        "content-type": req.headers["content-type"],
        "x-forwarded-for": req.headers["x-forwarded-for"],
      }
    : {};

  return {
    method: req.method,
    url: req.url,
    headers: safeHeaders,
    ...context,
  };
}

// Error logging helper with stack trace
export function logError(
  error: unknown,
  context?: Record<string, unknown>
): { message: string; stack?: string; name?: string } & Record<
  string,
  unknown
> {
  if (error instanceof Error) {
    return {
      message: error.message,
      stack: error.stack,
      name: error.name,
      ...context,
    };
  }
  return {
    message: String(error),
    ...context,
  };
}

// Performance timing helper
export function createTimer() {
  const start = performance.now();
  return {
    elapsed(): number {
      return Math.round(performance.now() - start);
    },
    log(logger: pino.Logger, message: string, context?: Record<string, unknown>) {
      logger.info({ ...context, durationMs: this.elapsed() }, message);
    },
  };
}
