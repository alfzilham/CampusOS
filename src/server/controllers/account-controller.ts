import { AppError } from "../services/app-error";
import { cancelAccountDeletion, exportAccountData, getDeletionStatus, requestAccountDeletion } from "../services/account-service";
import type { AccountActor, AccountDependencies } from "../services/account-service";
import { internalError, jsonError, jsonSuccess } from "../http/api-response";
import { parseJsonBody } from "../http/parse-json-body";
import { z } from "zod";

interface Dependencies extends AccountDependencies {
  getActor(request: Request, requiredScopes: readonly string[]): Promise<AccountActor | null>;
  assertMutationOrigin(request: Request): void;
  verifyPassword(request: Request, password: string): Promise<boolean>;
}

const deletionSchema = z.object({ password: z.string().min(1).max(128) }).strict();

function handleError(error: unknown) {
  if (error instanceof AppError) return jsonError(error);
  return internalError();
}

const unauthenticated = () => jsonError(new AppError("UNAUTHENTICATED", 401, "Authentication is required."));

export function createAccountControllers(deps: Dependencies) {
  return {
    async export(request: Request) {
      try {
        const actor = await deps.getActor(request, ["profile:read"]);
        if (!actor) return unauthenticated();
        const data = await exportAccountData(actor, deps);
        return new Response(JSON.stringify({ data, meta: { requestId: crypto.randomUUID() } }, null, 2), {
          headers: { "Content-Type": "application/json", "Content-Disposition": 'attachment; filename="campusos-data.json"', "Cache-Control": "no-store" },
        });
      } catch (error) { return handleError(error); }
    },

    async deletionStatus(request: Request) {
      try {
        const actor = await deps.getActor(request, ["profile:read"]);
        if (!actor) return unauthenticated();
        return jsonSuccess(await getDeletionStatus(actor, deps));
      } catch (error) { return handleError(error); }
    },

    /** Web session only: requires the current password and ends every session. */
    async requestDeletion(request: Request) {
      try {
        deps.assertMutationOrigin(request);
        const actor = await deps.getActor(request, ["profile:write"]);
        if (!actor) return unauthenticated();
        const parsed = deletionSchema.safeParse(await parseJsonBody(request));
        if (!parsed.success) return jsonError(new AppError("INVALID_REQUEST", 400, "Password is required."));
        const passwordVerified = await deps.verifyPassword(request, parsed.data.password);
        return jsonSuccess(await requestAccountDeletion(actor, { passwordVerified }, deps));
      } catch (error) { return handleError(error); }
    },

    async cancelDeletion(request: Request) {
      try {
        deps.assertMutationOrigin(request);
        const actor = await deps.getActor(request, ["profile:write"]);
        if (!actor) return unauthenticated();
        return jsonSuccess(await cancelAccountDeletion(actor, deps));
      } catch (error) { return handleError(error); }
    },
  };
}
