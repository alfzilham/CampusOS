import { AppError } from "./app-error";
import type { NotificationPreferences, NotificationPreferencesPatch } from "../models/notification-preference-schema";

export interface NotificationPreferenceActor { id: string; role: string }
export interface NotificationPreferenceRepository {
  getOwnedNotificationPreferences(ownerId: string): Promise<NotificationPreferences>;
  updateOwnedNotificationPreferences(ownerId: string, patch: NotificationPreferencesPatch): Promise<NotificationPreferences | null>;
}

function assertRole(actor: NotificationPreferenceActor) {
  if (actor.role !== "student" && actor.role !== "assistant") {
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
  const result = await repository.updateOwnedNotificationPreferences(actor.id, patch);
  if (!result) throw new AppError("NOT_FOUND", 404, "User not found.");
  return result;
}
