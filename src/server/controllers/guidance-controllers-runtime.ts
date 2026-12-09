import "server-only";
import { auditRepository } from "../models/audit-model";
import { guidanceRepository } from "../models/guidance-model";
import { recordAuditEvent } from "../services/audit-service";
import { assertCookieMutationOrigin, getAuthenticatedProfile } from "../services/auth-service";
import { createGuidanceControllers } from "./guidance-controllers";

export const guidanceControllers = createGuidanceControllers(
  { getActor: (request, scopes) => getAuthenticatedProfile(request, scopes), assertMutationOrigin: assertCookieMutationOrigin },
  { repository: guidanceRepository, audit: (event) => recordAuditEvent(event, auditRepository) },
);
