import "server-only";
import { getServerEnv } from "../env";
import { NoopErrorReporter, parseDsn, SentryErrorReporter, type ErrorContext, type ErrorReporter } from "./error-reporter";

let reporter: ErrorReporter | undefined;

function getReporter(): ErrorReporter {
  if (reporter) return reporter;
  const env = getServerEnv();
  const dsn = env.SENTRY_DSN ? parseDsn(env.SENTRY_DSN) : null;
  reporter = dsn ? new SentryErrorReporter(dsn, env.SENTRY_ENVIRONMENT ?? env.NODE_ENV) : new NoopErrorReporter();
  return reporter;
}

export function captureException(error: unknown, context?: ErrorContext): Promise<void> {
  return getReporter().capture(error, context);
}
