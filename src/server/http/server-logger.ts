import "server-only";

type ApiMethod = "GET" | "POST" | "PATCH" | "DELETE";
type LogLevel = "info" | "error";

interface ApiRequestLog {
  timestamp: string;
  level: LogLevel;
  event: "http.request";
  requestId: string;
  method: ApiMethod;
  route: string;
  status: number;
  durationMs: number;
}

type ApiHandler<Args extends [Request, ...unknown[]]> = (...args: Args) => Response | Promise<Response>;

function writeLog(record: ApiRequestLog): void {
  console.info(JSON.stringify(record));
}

export function withApiLogging<Args extends [Request, ...unknown[]]>(
  route: string,
  method: ApiMethod,
  handler: ApiHandler<Args>,
): (...args: Args) => Promise<Response> {
  return async (...args) => {
    const startedAt = performance.now();
    const requestId = crypto.randomUUID();
    const log = (status: number) => writeLog({
      timestamp: new Date().toISOString(),
      level: status >= 500 ? "error" : "info",
      event: "http.request",
      requestId,
      method,
      route,
      status,
      durationMs: Math.max(0, Math.round(performance.now() - startedAt)),
    });

    try {
      const response = await handler(...args);
      log(response.status);
      return response;
    } catch (error) {
      log(500);
      throw error;
    }
  };
}
