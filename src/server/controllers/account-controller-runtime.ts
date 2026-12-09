import "server-only";
import { getAuth } from "../auth";
import { accountRepository } from "../models/account-model";
import { auditRepository } from "../models/audit-model";
import { recordAuditEvent } from "../services/audit-service";
import { assertCookieMutationOrigin, getAuthenticatedProfile } from "../services/auth-service";
import { createAccountControllers } from "./account-controller";

export const accountControllers = createAccountControllers({
  getActor: (request, scopes) => getAuthenticatedProfile(request, scopes),
  assertMutationOrigin: assertCookieMutationOrigin,
  repository: accountRepository,
  audit: (event) => recordAuditEvent(event, auditRepository),
  async verifyPassword(request, password) {
    try {
      await getAuth().api.verifyPassword({ body: { password }, headers: request.headers });
      return true;
    } catch {
      return false;
    }
  },
});
