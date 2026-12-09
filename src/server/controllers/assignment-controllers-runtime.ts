import "server-only";
import { assignmentRepository } from "../models/assignment-model";
import { auditRepository } from "../models/audit-model";
import { recordAuditEvent } from "../services/audit-service";
import { assertCookieMutationOrigin, getAuthenticatedProfile } from "../services/auth-service";
import { createAssignmentControllers } from "./assignment-controllers";

export const assignmentControllers = createAssignmentControllers(
  { getActor: (request, scopes) => getAuthenticatedProfile(request, scopes), assertMutationOrigin: assertCookieMutationOrigin },
  { repository: assignmentRepository, audit: (event) => recordAuditEvent(event, auditRepository) },
);
