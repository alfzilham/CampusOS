import { getOAuthConsentInfoController } from "@/server/controllers/oauth-consent-controller";
import { withApiLogging } from "@/server/http/server-logger";

export const runtime = "nodejs";
export const GET = withApiLogging("/api/v1/auth/consent-info", "GET", getOAuthConsentInfoController);
