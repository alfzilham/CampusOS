import "server-only";
import { verifyOAuthQueryParams } from "@better-auth/oauth-provider";
import { AppError } from "../services/app-error";
import { getAuth } from "../auth";
import { getServerEnv } from "../env";
import { internalError, jsonError, jsonSuccess } from "../http/api-response";

export async function getOAuthConsentInfoController(request: Request) {
  try {
    if (getServerEnv().CAMPUSOS_DEMO_MODE) {
      return jsonError(new AppError("SERVICE_UNAVAILABLE", 503, "OAuth consent is unavailable in demo mode."));
    }

    const params = new URL(request.url).searchParams;
    const signedNames = new Set(["sig", "ba_param", ...params.getAll("ba_param")]);
    const oauthQuery = new URLSearchParams([...params].filter(([key]) => signedNames.has(key))).toString();
    const auth = getAuth();
    const { secret } = await auth.$context;
    if (!(await verifyOAuthQueryParams(oauthQuery, secret))) {
      return jsonError(new AppError("INVALID_REQUEST", 400, "OAuth request could not be verified."));
    }

    const signed = new URLSearchParams(oauthQuery);
    const clientId = signed.get("client_id");
    const redirectUri = signed.get("redirect_uri");
    if (!clientId || !redirectUri) {
      return jsonError(new AppError("INVALID_REQUEST", 400, "OAuth request is incomplete."));
    }

    const session = await auth.api.getSession({ headers: request.headers });
    if (!session) return jsonError(new AppError("UNAUTHENTICATED", 401, "Sign in before approving access."));

    try {
      const client = await auth.api.getOAuthClientPublic({ query: { client_id: clientId }, headers: request.headers });
      return jsonSuccess({
        clientName: client.client_name || "Application",
        redirectUri,
        scopes: (signed.get("scope") ?? "").split(/\s+/).filter(Boolean),
      });
    } catch {
      return jsonError(new AppError("NOT_FOUND", 404, "OAuth client is unavailable."));
    }
  } catch {
    return internalError();
  }
}
