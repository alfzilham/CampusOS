import { studentProfileInputSchema } from "../models/student-profile-schema";
import { AppError } from "../services/app-error";
import { getStudentProfile, saveStudentProfile } from "../services/student-profile-service";
import type { StudentProfileActor, StudentProfileRepository } from "../services/student-profile-service";
import { internalError, jsonError, jsonSuccess } from "../http/api-response";
import { parseJsonBody } from "../http/parse-json-body";

interface Dependencies {
  getActor(request: Request, requiredScopes: readonly string[]): Promise<StudentProfileActor | null>;
  assertMutationOrigin(request: Request): void;
  repository: StudentProfileRepository;
}

function handleError(error: unknown) {
  if (error instanceof AppError) return jsonError(error);
  return internalError();
}

export function createStudentProfileControllers(dependencies: Dependencies) {
  return {
    async get(request: Request) {
      try {
        const actor = await dependencies.getActor(request, ["profile:read"]);
        if (!actor) return jsonError(new AppError("UNAUTHENTICATED", 401, "Authentication is required."));
        return jsonSuccess(await getStudentProfile(actor, dependencies.repository));
      } catch (error) { return handleError(error); }
    },

    /** Web session only: no mobile token is issued the `profile:write` scope. */
    async put(request: Request) {
      try {
        dependencies.assertMutationOrigin(request);
        const actor = await dependencies.getActor(request, ["profile:write"]);
        if (!actor) return jsonError(new AppError("UNAUTHENTICATED", 401, "Authentication is required."));
        const parsed = studentProfileInputSchema.safeParse(await parseJsonBody(request));
        if (!parsed.success) return jsonError(new AppError("INVALID_REQUEST", 400, "Profile data is invalid."));
        return jsonSuccess(await saveStudentProfile(actor, parsed.data, dependencies.repository));
      } catch (error) { return handleError(error); }
    },
  };
}
