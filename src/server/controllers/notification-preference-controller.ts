import { notificationPreferencesPatchSchema } from "../models/notification-preference-schema";
import { AppError } from "../services/app-error";
import {
  getNotificationPreferencesForActor,
  updateNotificationPreferencesForActor,
} from "../services/notification-preference-service";
import type {
  NotificationPreferenceActor,
  NotificationPreferenceRepository,
} from "../services/notification-preference-service";
import { internalError, jsonError, jsonSuccess } from "../http/api-response";
import { parseJsonBody } from "../http/parse-json-body";

interface Dependencies {
  getActor(request: Request, requiredScopes: readonly string[]): Promise<NotificationPreferenceActor | null>;
  assertMutationOrigin(request: Request): void;
  repository: NotificationPreferenceRepository;
}

function handleError(error: unknown) {
  if (error instanceof AppError) return jsonError(error);
  return internalError();
}

export function createNotificationPreferenceControllers(dependencies: Dependencies) {
  return {
    async get(request: Request) {
      try {
        const actor = await dependencies.getActor(request, ["notifications:read"]);
        if (!actor) return jsonError(new AppError("UNAUTHENTICATED", 401, "Authentication is required."));
        return jsonSuccess(await getNotificationPreferencesForActor(actor, dependencies.repository));
      } catch (error) { return handleError(error); }
    },

    async patch(request: Request) {
      try {
        dependencies.assertMutationOrigin(request);
        const actor = await dependencies.getActor(request, ["notifications:write"]);
        if (!actor) return jsonError(new AppError("UNAUTHENTICATED", 401, "Authentication is required."));
        const body = await parseJsonBody(request);
        const parsed = notificationPreferencesPatchSchema.safeParse(body);
        if (!parsed.success) return jsonError(new AppError("INVALID_REQUEST", 400, "Notification preferences are invalid."));
        return jsonSuccess(await updateNotificationPreferencesForActor(actor, parsed.data, dependencies.repository));
      } catch (error) { return handleError(error); }
    },
  };
}
