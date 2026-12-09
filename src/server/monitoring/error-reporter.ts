import { scrubPath, scrubText } from "./scrub";

export interface ErrorContext {
  /** Route template or path. Query strings are dropped. */
  route?: string;
  method?: string;
  requestId?: string;
  digest?: string;
}

export interface ErrorReporter {
  capture(error: unknown, context?: ErrorContext): Promise<void>;
}

export class NoopErrorReporter implements ErrorReporter {
  async capture(): Promise<void> {}
}

export interface ParsedDsn {
  key: string;
  endpoint: string;
}

export function parseDsn(dsn: string): ParsedDsn | null {
  try {
    const url = new URL(dsn);
    const projectId = url.pathname.replace(/^\/+/, "");
    if (!url.username || !projectId || url.protocol !== "https:") return null;
    return { key: url.username, endpoint: `${url.protocol}//${url.host}/api/${projectId}/envelope/` };
  } catch {
    return null;
  }
}

function frames(stack: string | undefined) {
  if (!stack) return [];
  const result: { function: string; filename: string; lineno?: number }[] = [];
  for (const line of stack.split("\n")) {
    const match = /^\s*at\s+(?:(.+?)\s+\()?(.+?)(?::(\d+):\d+)?\)?$/.exec(line);
    if (!match) continue;
    // Keep project-relative paths only; absolute paths can include usernames.
    const file = (match[2] ?? "").replace(/\\/g, "/").replace(/^.*\/(src|\.next|node_modules)\//, "$1/").split("/").slice(-4).join("/");
    result.push({ function: match[1] ?? "?", filename: scrubText(file, 200), lineno: match[3] ? Number(match[3]) : undefined });
  }
  return result.reverse().slice(-30);
}

/** Builds a Sentry event with no request data, user data, cookies or headers. */
export function buildEvent(error: unknown, context: ErrorContext, environment: string) {
  const err = error instanceof Error ? error : new Error(typeof error === "string" ? error : "Non-error thrown");
  return {
    event_id: crypto.randomUUID().replace(/-/g, ""),
    timestamp: Date.now() / 1000,
    platform: "node",
    level: "error",
    environment,
    exception: { values: [{ type: scrubText(err.name, 100), value: scrubText(err.message), stacktrace: { frames: frames(err.stack) } }] },
    tags: {
      ...(context.method ? { method: context.method } : {}),
      ...(context.route ? { route: scrubPath(context.route) } : {}),
      ...(context.requestId ? { request_id: scrubText(context.requestId, 64) } : {}),
      ...(context.digest ? { digest: scrubText(context.digest, 64) } : {}),
    },
  };
}

export class SentryErrorReporter implements ErrorReporter {
  constructor(
    private readonly dsn: ParsedDsn,
    private readonly environment: string,
    private readonly fetchImpl: typeof fetch = fetch,
  ) {}

  async capture(error: unknown, context: ErrorContext = {}): Promise<void> {
    try {
      const event = buildEvent(error, context, this.environment);
      const body = [JSON.stringify({ event_id: event.event_id }), JSON.stringify({ type: "event" }), JSON.stringify(event)].join("\n");
      await this.fetchImpl(this.dsn.endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/x-sentry-envelope", "X-Sentry-Auth": `Sentry sentry_version=7, sentry_client=campusos/1, sentry_key=${this.dsn.key}` },
        body,
        signal: AbortSignal.timeout(3000),
      });
    } catch {
      // Monitoring must never break a request.
    }
  }
}
