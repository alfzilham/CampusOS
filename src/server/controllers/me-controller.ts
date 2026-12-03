import "server-only";
import { AppError } from "../services/app-error";
import { getAuthenticatedProfile } from "../services/auth-service";
import { internalError, jsonError, jsonSuccess } from "../http/api-response";

export async function getMeController(request: Request) {
  try {
    const profile = await getAuthenticatedProfile(request, ["profile:read"]);
    if (!profile) return jsonError(new AppError("UNAUTHENTICATED", 401, "Authentication is required."));
    return jsonSuccess(profile);
  } catch (error) {
    if (error instanceof AppError) return jsonError(error);
    return internalError();
  }
}
