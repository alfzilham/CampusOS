import "server-only";
import { enrollmentRepository } from "../models/enrollment-model";
import { assertCookieMutationOrigin, getAuthenticatedProfile } from "../services/auth-service";
import { createEnrollmentControllers } from "./enrollment-controllers";

export const enrollmentControllers = createEnrollmentControllers(
  { getActor: (request, scopes) => getAuthenticatedProfile(request, scopes), assertMutationOrigin: assertCookieMutationOrigin },
  { repository: enrollmentRepository },
);
