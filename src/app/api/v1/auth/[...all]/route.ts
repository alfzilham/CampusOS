import { getAuth } from "@/server/auth";
import { getServerEnv } from "@/server/env";
import { toNextJsHandler } from "better-auth/next-js";
import { withApiLogging } from "@/server/http/server-logger";

export const runtime = "nodejs";

async function handle(request: Request) {
  try {
    if (getServerEnv().CAMPUSOS_DEMO_MODE) {
      return Response.json(
        { error: "server_error", error_description: "Authentication is unavailable in demo mode." },
        { status: 503, headers: { "Cache-Control": "no-store" } },
      );
    }
    const handlers = toNextJsHandler(getAuth());
    return request.method === "GET" ? handlers.GET(request) : handlers.POST(request);
  } catch {
    return Response.json(
      { error: "server_error", error_description: "Authentication service is unavailable." },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}

export const GET = withApiLogging("/api/v1/auth/[...all]", "GET", handle);
export const POST = withApiLogging("/api/v1/auth/[...all]", "POST", handle);
