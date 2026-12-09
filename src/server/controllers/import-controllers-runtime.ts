import "server-only";
import { auditRepository } from "../models/audit-model";
import { importRepository } from "../models/import-model";
import { recordAuditEvent } from "../services/audit-service";
import { assertCookieMutationOrigin, getAuthenticatedProfile } from "../services/auth-service";
import { createImportControllers } from "./import-controllers";

export const importControllers = createImportControllers(
  { getActor: (request, scopes) => getAuthenticatedProfile(request, scopes), assertMutationOrigin: assertCookieMutationOrigin },
  { repository: importRepository, audit: (event) => recordAuditEvent(event, auditRepository) },
);
