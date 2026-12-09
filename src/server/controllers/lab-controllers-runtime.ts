import "server-only";
import { auditRepository } from "../models/audit-model";
import { labRepository } from "../models/lab-model";
import { recordAuditEvent } from "../services/audit-service";
import { assertCookieMutationOrigin, getAuthenticatedProfile } from "../services/auth-service";
import { createLabControllers } from "./lab-controllers";

export const labControllers = createLabControllers(
  { getActor: (request, scopes) => getAuthenticatedProfile(request, scopes), assertMutationOrigin: assertCookieMutationOrigin },
  { repository: labRepository, audit: (event) => recordAuditEvent(event, auditRepository) },
);
