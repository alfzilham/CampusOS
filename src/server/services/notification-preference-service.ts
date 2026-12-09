import { AppError } from "./app-error";
import type { NotificationPreferences, NotificationPreferencesPatch } from "../models/notification-preference-schema";
import { isAppRole } from "../rbac";

export interface NotificationPreferenceActor { id: string; role: string }
export interface NotificationPreferenceRepository {
  getOwnedNotificationPreferences(ownerId: string): Promise<NotificationPreferences>;
  findOwnedCourseIds(ownerId: string, ids: string[]): Promise<string[]>;
  updateOwnedNotificationPreferences(ownerId: string, patch: NotificationPreferencesPatch): Promise<NotificationPreferences | null>;
}

function assertRole(actor: NotificationPreferenceActor) {
  if (!isAppRole(actor.role)) {
    throw new AppError("FORBIDDEN", 403, "You do not have permission to access notification preferences.");
  }
}

export async function getNotificationPreferencesForActor(
  actor: NotificationPreferenceActor,
  repository: NotificationPreferenceRepository,
) {
  assertRole(actor);
  return repository.getOwnedNotificationPreferences(actor.id);
}

export async function updateNotificationPreferencesForActor(
  actor: NotificationPreferenceActor,
  patch: NotificationPreferencesPatch,
  repository: NotificationPreferenceRepository,
) {
  assertRole(actor);
  const requestedIds = Object.keys(patch.classes ?? {});
  if (requestedIds.length) {
    const ownedIds = new Set(await repository.findOwnedCourseIds(actor.id, requestedIds));
    if (requestedIds.some((id) => !ownedIds.has(id))) {
      throw new AppError("INVALID_REQUEST", 400, "One or more classes are unavailable.");
    }
  }
  const result = await repository.updateOwnedNotificationPreferences(actor.id, patch);
  if (!result) throw new AppError("NOT_FOUND", 404, "User not found.");
  return result;
}
