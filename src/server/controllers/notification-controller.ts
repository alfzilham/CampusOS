import { notificationIdSchema, notificationListQuerySchema, notificationReadUpdateSchema } from "../models/notification-schema";
import type { NotificationReadStateDto } from "../models/notification-model";
import { AppError } from "../services/app-error";
import {
  listNotificationsForActor,
  markAllNotificationsReadForActor,
  updateNotificationReadStateForActor,
} from "../services/notification-service";
import type { NotificationActor, NotificationRepository } from "../services/notification-service";
import { internalError, jsonError, jsonSuccess } from "../http/api-response";
import { parseJsonBody } from "../http/parse-json-body";

export interface NotificationControllerDependencies {
  getActor(request: Request, requiredScopes: readonly string[]): Promise<NotificationActor | null>;
  assertMutationOrigin(request: Request): void;
  repository: NotificationRepository;
}

function handleError(error: unknown) {
  if (error instanceof AppError) return jsonError(error);
  return internalError();
}

export function createNotificationControllers(dependencies: NotificationControllerDependencies) {
  return {
    async list(request: Request) {
      try {
        const actor = await dependencies.getActor(request, ["notifications:read"]);
        if (!actor) return jsonError(new AppError("UNAUTHENTICATED", 401, "Authentication is required."));
        const url = new URL(request.url);
        const parsed = notificationListQuerySchema.safeParse({
          page: url.searchParams.get("page") ?? undefined,
          limit: url.searchParams.get("limit") ?? undefined,
          unreadOnly: url.searchParams.get("unreadOnly") ?? undefined,
        });
        if (!parsed.success) return jsonError(new AppError("INVALID_REQUEST", 400, "Notification query parameters are invalid."));
        const page = await listNotificationsForActor(actor, parsed.data, dependencies.repository);
        return jsonSuccess(page.items, {
          page: parsed.data.page,
          limit: parsed.data.limit,
          total: page.total,
          totalPages: Math.ceil(page.total / parsed.data.limit),
        });
      } catch (error) { return handleError(error); }
    },

    async updateReadState(request: Request, rawId: string) {
      try {
        dependencies.assertMutationOrigin(request);
        const actor = await dependencies.getActor(request, ["notifications:write"]);
        if (!actor) return jsonError(new AppError("UNAUTHENTICATED", 401, "Authentication is required."));
        const id = notificationIdSchema.safeParse(rawId);
        if (!id.success) return jsonError(new AppError("INVALID_REQUEST", 400, "Notification ID is invalid."));
        const body = await parseJsonBody(request);
        const parsed = notificationReadUpdateSchema.safeParse(body);
        if (!parsed.success) return jsonError(new AppError("INVALID_REQUEST", 400, "Notification read state is invalid."));
        const result: NotificationReadStateDto = await updateNotificationReadStateForActor(actor, id.data, parsed.data.read, dependencies.repository);
        return jsonSuccess(result);
      } catch (error) { return handleError(error); }
    },

    async markAllRead(request: Request) {
      try {
        dependencies.assertMutationOrigin(request);
        const actor = await dependencies.getActor(request, ["notifications:write"]);
        if (!actor) return jsonError(new AppError("UNAUTHENTICATED", 401, "Authentication is required."));
        const updated = await markAllNotificationsReadForActor(actor, dependencies.repository);
        return jsonSuccess({ updated });
      } catch (error) { return handleError(error); }
    },
  };
}
