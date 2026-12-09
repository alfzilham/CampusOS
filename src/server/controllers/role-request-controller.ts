import { roleRequestCreateSchema, roleRequestDecisionSchema, roleRequestIdSchema, roleRequestListQuerySchema } from "../models/role-request-schema";
import { AppError } from "../services/app-error";
import { createRoleRequest, decideRoleRequest, listOwnRoleRequests, listRoleRequestsForAdmin } from "../services/role-request-service";
import type { RoleRequestActor, RoleRequestDependencies } from "../services/role-request-service";
import { internalError, jsonError, jsonSuccess } from "../http/api-response";
import { parseJsonBody } from "../http/parse-json-body";

interface Dependencies extends RoleRequestDependencies {
  getActor(request: Request, requiredScopes: readonly string[]): Promise<RoleRequestActor | null>;
  assertMutationOrigin(request: Request): void;
}

const unauthenticated = () => jsonError(new AppError("UNAUTHENTICATED", 401, "Authentication is required."));
function handleError(error: unknown) {
  if (error instanceof AppError) return jsonError(error);
  return internalError();
}

/** Writes and every admin endpoint are web-session only: no mobile token carries `profile:write` or an admin scope. */
export function createRoleRequestControllers(deps: Dependencies) {
  return {
    async listOwn(request: Request) {
      try {
        const actor = await deps.getActor(request, ["profile:read"]);
        if (!actor) return unauthenticated();
        return jsonSuccess(await listOwnRoleRequests(actor, deps));
      } catch (error) { return handleError(error); }
    },

    async create(request: Request) {
      try {
        deps.assertMutationOrigin(request);
        const actor = await deps.getActor(request, ["profile:write"]);
        if (!actor) return unauthenticated();
        const parsed = roleRequestCreateSchema.safeParse(await parseJsonBody(request));
        if (!parsed.success) return jsonError(new AppError("INVALID_REQUEST", 400, "Role request is invalid."));
        return jsonSuccess(await createRoleRequest(actor, parsed.data, deps));
      } catch (error) { return handleError(error); }
    },

    async adminList(request: Request) {
      try {
        const actor = await deps.getActor(request, ["admin:read"]);
        if (!actor) return unauthenticated();
        const parsed = roleRequestListQuerySchema.safeParse(Object.fromEntries(new URL(request.url).searchParams.entries()));
        if (!parsed.success) return jsonError(new AppError("INVALID_REQUEST", 400, "Query parameters are invalid."));
        const result = await listRoleRequestsForAdmin(actor, parsed.data, deps);
        return jsonSuccess(result.items, { page: parsed.data.page, limit: parsed.data.limit, total: result.total, totalPages: Math.ceil(result.total / parsed.data.limit) });
      } catch (error) { return handleError(error); }
    },

    async adminDecide(request: Request, rawId: string) {
      try {
        deps.assertMutationOrigin(request);
        const actor = await deps.getActor(request, ["admin:write"]);
        if (!actor) return unauthenticated();
        const id = roleRequestIdSchema.safeParse(rawId);
        const body = roleRequestDecisionSchema.safeParse(await parseJsonBody(request));
        if (!id.success || !body.success) return jsonError(new AppError("INVALID_REQUEST", 400, "Decision is invalid."));
        return jsonSuccess(await decideRoleRequest(actor, id.data, body.data, deps));
      } catch (error) { return handleError(error); }
    },
  };
}
