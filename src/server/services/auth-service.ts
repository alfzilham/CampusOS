import "server-only";
import { createAuthClient } from "better-auth/client";
import { oauthProviderResourceClient } from "@better-auth/oauth-provider/resource-client";
import { getApiResource } from "../env-schema";
import { getServerEnv } from "../env";
import { getAuth } from "../auth";
import { findAuthenticatedProfile } from "../models/user-model";
import { AppError } from "./app-error";

let resourceClient: ReturnType<typeof createResourceClient> | undefined;

function createResourceClient() {
  return createAuthClient({ plugins: [oauthProviderResourceClient(getAuth())] });
}

export async function getAuthenticatedProfile(request: Request, requiredScopes: readonly string[] = []) {
  const env = getServerEnv();
  if (env.CAMPUSOS_DEMO_MODE) return null;

  const authorization = request.headers.get("authorization");
  let userId: string | undefined;

  if (authorization) {
    if (!authorization.startsWith("Bearer ")) return null;
    try {
      resourceClient ??= createResourceClient();
      const verifyAccessTokenRequest = resourceClient.verifyAccessTokenRequest;
      if (!verifyAccessTokenRequest) return null;
      const payload = await verifyAccessTokenRequest(request, {
        requiredScopes,
        verifyOptions: {
          issuer: `${env.BETTER_AUTH_URL.replace(/\/$/, "")}/api/v1/auth`,
          audience: getApiResource(env.BETTER_AUTH_URL),
          typ: "at+jwt",
          requiredClaims: ["azp"],
        },
      });
      userId = payload.sub;
    } catch (error) {
      const verificationError = error as { statusCode?: unknown; headers?: HeadersInit };
      if (verificationError.statusCode === 401 || verificationError.statusCode === 403) {
        const status = verificationError.statusCode;
        const headers = new Headers(verificationError.headers);
        throw new AppError(
          status === 403 ? "FORBIDDEN" : "UNAUTHENTICATED",
          status,
          status === 403 ? "The access token does not have the required scope." : "The bearer access token is invalid.",
          headers.has("WWW-Authenticate") ? { "WWW-Authenticate": headers.get("WWW-Authenticate")! } : undefined,
        );
      }
      return null;
    }
  } else {
    const session = await getAuth().api.getSession({ headers: request.headers });
    userId = session?.user.id;
  }

  if (!userId) return null;
  return findAuthenticatedProfile(userId);
}

export function assertCookieMutationOrigin(request: Request) {
  if (request.headers.get("authorization")?.startsWith("Bearer ")) return;

  const expectedOrigin = new URL(getServerEnv().BETTER_AUTH_URL).origin;
  const origin = request.headers.get("origin");
  if (origin !== expectedOrigin) {
    throw new AppError("FORBIDDEN", 403, "Request origin is not allowed.");
  }
}
