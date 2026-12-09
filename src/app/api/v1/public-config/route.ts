import { getServerEnv } from "@/server/env";
import { jsonSuccess } from "@/server/http/api-response";
import { withApiLogging } from "@/server/http/server-logger";
import { buildPublicConfig } from "@/server/public-config";

export const runtime = "nodejs";
export const GET = withApiLogging("/api/v1/public-config", "GET", () => jsonSuccess(buildPublicConfig(getServerEnv())));
