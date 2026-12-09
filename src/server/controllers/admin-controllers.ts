import { adminIdSchema, adminProjectQuerySchema, auditQuerySchema, userInviteSchema, userListQuerySchema, userPatchSchema } from "../models/admin-schema";
import { AppError } from "../services/app-error";
import * as service from "../services/admin-service";
import type { AdminActor, AdminDependencies } from "../services/admin-service";
import { createHandler, type HandlerDeps } from "../http/handler";

/** No token carries this scope: every admin endpoint needs a web session. */
const STAFF = ["staff:web"] as const;

export function createAdminControllers(http: HandlerDeps<AdminActor>, deps: AdminDependencies) {
  return {
    users: createHandler(http, { scopes: STAFF, query: userListQuerySchema, paginated: true, run: ({ actor, query }) => service.listUsers(actor, query, deps) }),
    updateUser: createHandler(http, {
      scopes: STAFF, mutation: true, body: userPatchSchema,
      run: ({ actor, params, body }) => {
        const id = adminIdSchema.safeParse(params.userId);
        if (!id.success) throw new AppError("INVALID_REQUEST", 400, "Identifier is invalid.");
        return service.updateUser(actor, id.data, body, deps);
      },
    }),
    invite: createHandler(http, { scopes: STAFF, mutation: true, body: userInviteSchema, run: ({ actor, body }) => service.inviteUser(actor, body, deps) }),
    audit: createHandler(http, { scopes: STAFF, query: auditQuerySchema, paginated: true, run: ({ actor, query }) => service.listAuditLog(actor, query, deps) }),
    projects: createHandler(http, { scopes: STAFF, query: adminProjectQuerySchema, run: ({ actor, query }) => service.listFinalProjects(actor, query, deps) }),
  };
}
