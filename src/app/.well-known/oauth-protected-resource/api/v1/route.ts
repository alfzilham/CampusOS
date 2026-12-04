import { getServerEnv } from "@/server/env";
import { getProtectedResourceMetadata } from "@/server/oauth-scopes";

export const runtime = "nodejs";

export function GET() {
  const env = getServerEnv();
  return Response.json(getProtectedResourceMetadata(env.BETTER_AUTH_URL), { headers: { "Cache-Control": "public, max-age=300" } });
}
