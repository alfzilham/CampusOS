import { AppError } from "./app-error";
import type { NotificationPage, NotificationReadStateDto } from "../models/notification-model";
import type { NotificationListQuery } from "../models/notification-schema";
import { isAppRole } from "../rbac";

export interface NotificationActor { id: string; role: string }
export interface NotificationRepository {
  listOwnedNotifications(ownerId: string, query: NotificationListQuery): Promise<NotificationPage>;
  updateOwnedNotificationReadState(ownerId: string, id: string, read: boolean): Promise<NotificationReadStateDto | null>;
  markAllOwnedNotificationsRead(ownerId: string): Promise<number>;
}

function assertRole(actor: NotificationActor) {
  if (!isAppRole(actor.role)) {
    throw new AppError("FORBIDDEN", 403, "You do not have permission to access these notifications.");
  }
}

export async function listNotificationsForActor(actor: NotificationActor, query: NotificationListQuery, repository: NotificationRepository) {
  assertRole(actor);
  return repository.listOwnedNotifications(actor.id, query);
}

export async function updateNotificationReadStateForActor(actor: NotificationActor, id: string, read: boolean, repository: NotificationRepository) {
  assertRole(actor);
  const result = await repository.updateOwnedNotificationReadState(actor.id, id, read);
  if (!result) throw new AppError("NOT_FOUND", 404, "Notification not found.");
  return result;
}

export async function markAllNotificationsReadForActor(actor: NotificationActor, repository: NotificationRepository) {
  assertRole(actor);
  return repository.markAllOwnedNotificationsRead(actor.id);
}
