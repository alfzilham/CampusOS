import "server-only";
import { assertCookieMutationOrigin, getAuthenticatedProfile } from "../services/auth-service";
import { studentProfileRepository } from "../models/student-profile-model";
import { createStudentProfileControllers } from "./student-profile-controller";

export const studentProfileControllers = createStudentProfileControllers({
  getActor: (request, scopes) => getAuthenticatedProfile(request, scopes),
  assertMutationOrigin: assertCookieMutationOrigin,
  repository: studentProfileRepository,
});
