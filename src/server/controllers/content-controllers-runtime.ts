import "server-only";
import { auditRepository } from "../models/audit-model";
import { contentRepository } from "../models/content-model";
import { recordAuditEvent } from "../services/audit-service";
import { assertCookieMutationOrigin, getAuthenticatedProfile } from "../services/auth-service";
import { createContentControllers } from "./content-controllers";

export const contentControllers = createContentControllers(
  { getActor: (request, scopes) => getAuthenticatedProfile(request, scopes), assertMutationOrigin: assertCookieMutationOrigin },
  { repository: contentRepository, audit: (event) => recordAuditEvent(event, auditRepository) },
);
