import "server-only";
import { auditRepository } from "../models/audit-model";
import { lecturerClassRepository } from "../models/lecturer-class-model";
import { recordAuditEvent } from "../services/audit-service";
import { assertCookieMutationOrigin, getAuthenticatedProfile } from "../services/auth-service";
import { createLecturerClassControllers } from "./lecturer-class-controllers";

export const lecturerClassControllers = createLecturerClassControllers(
  { getActor: (request, scopes) => getAuthenticatedProfile(request, scopes), assertMutationOrigin: assertCookieMutationOrigin },
  { repository: lecturerClassRepository, audit: (event) => recordAuditEvent(event, auditRepository) },
);
