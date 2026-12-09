import "server-only";
import { getServerEnv } from "../env";
import { isFlagEnabled } from "../feature-flags";
import { auditRepository } from "../models/audit-model";
import { roleRequestRepository } from "../models/role-request-model";
import { recordAuditEvent } from "../services/audit-service";
import { assertCookieMutationOrigin, getAuthenticatedProfile } from "../services/auth-service";
import { getEmailService } from "../services/email";
import { roleDecisionMessage } from "../services/email/templates";
import { createRoleRequestControllers } from "./role-request-controller";

export const roleRequestControllers = createRoleRequestControllers({
  getActor: (request, scopes) => getAuthenticatedProfile(request, scopes),
  assertMutationOrigin: assertCookieMutationOrigin,
  repository: roleRequestRepository,
  audit: (event) => recordAuditEvent(event, auditRepository),
  isEnabled: () => isFlagEnabled("roleRequests", getServerEnv()),
  async notify({ request, requester }, approved) {
    await getEmailService().send(roleDecisionMessage({ to: requester.email, name: requester.name, role: request.requestedRole, approved }));
  },
});
