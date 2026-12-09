import "server-only";
import { auditRepository } from "../models/audit-model";
import { classDocsRepository } from "../models/class-docs-model";
import { recordAuditEvent } from "../services/audit-service";
import { assertCookieMutationOrigin, getAuthenticatedProfile } from "../services/auth-service";
import { createClassDocsControllers } from "./class-docs-controllers";

export const classDocsControllers = createClassDocsControllers(
  { getActor: (request, scopes) => getAuthenticatedProfile(request, scopes), assertMutationOrigin: assertCookieMutationOrigin },
  { repository: classDocsRepository, audit: (event) => recordAuditEvent(event, auditRepository) },
);
