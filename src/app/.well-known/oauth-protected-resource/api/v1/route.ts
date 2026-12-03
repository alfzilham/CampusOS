import { getApiResource } from "@/server/env-schema";
import { getServerEnv } from "@/server/env";

export const runtime = "nodejs";

export function GET() {
  const env = getServerEnv();
  const authServer = `${env.BETTER_AUTH_URL.replace(/\/$/, "")}/api/v1/auth`;
  return Response.json({
    resource: getApiResource(env.BETTER_AUTH_URL),
    authorization_servers: [authServer],
    scopes_supported: ["profile:read", "tasks:read", "schedule:read"],
    bearer_methods_supported: ["header"],
  }, { headers: { "Cache-Control": "public, max-age=300" } });
}
