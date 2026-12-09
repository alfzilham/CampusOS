import "server-only";
import { getServerEnv } from "../env";
import { adminRepository } from "../models/admin-model";
import { auditRepository } from "../models/audit-model";
import { recordAuditEvent } from "../services/audit-service";
import { assertCookieMutationOrigin, getAuthenticatedProfile } from "../services/auth-service";
import { getEmailService } from "../services/email";
import { inviteMessage } from "../services/email/templates";
import { createAdminControllers } from "./admin-controllers";

export const adminControllers = createAdminControllers(
  { getActor: (request, scopes) => getAuthenticatedProfile(request, scopes), assertMutationOrigin: assertCookieMutationOrigin },
  {
    repository: adminRepository,
    audit: (event) => recordAuditEvent(event, auditRepository),
    async sendInvite(user) {
      const base = getServerEnv().BETTER_AUTH_URL.replace(/\/$/, "");
      await getEmailService().send(inviteMessage({ to: user.email, name: user.name, url: `${base}/lupa-kata-sandi` }));
    },
  },
);
