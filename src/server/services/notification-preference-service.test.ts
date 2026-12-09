import { describe, expect, it, vi } from "vitest";
import { defaultNotificationPreferences } from "../models/notification-preference-schema";
import { getNotificationPreferencesForActor, updateNotificationPreferencesForActor } from "./notification-preference-service";
import type { NotificationPreferenceRepository } from "./notification-preference-service";

const actor = { id: "student-1", role: "student" };

describe("notification preference service", () => {
  it("reads preferences through the authenticated owner", async () => {
    const repository: NotificationPreferenceRepository = {
      getOwnedNotificationPreferences: vi.fn().mockResolvedValue(defaultNotificationPreferences),
      findOwnedCourseIds: vi.fn().mockResolvedValue([]),
      updateOwnedNotificationPreferences: vi.fn(),
    };

    await expect(getNotificationPreferencesForActor(actor, repository)).resolves.toEqual(defaultNotificationPreferences);
    expect(repository.getOwnedNotificationPreferences).toHaveBeenCalledWith(actor.id);
  });

  it("updates only the authenticated owner's supplied fields", async () => {
    const repository: NotificationPreferenceRepository = {
      getOwnedNotificationPreferences: vi.fn(),
      findOwnedCourseIds: vi.fn().mockResolvedValue([]),
      updateOwnedNotificationPreferences: vi.fn().mockResolvedValue({ ...defaultNotificationPreferences, email: false }),
    };

    await updateNotificationPreferencesForActor(actor, { email: false }, repository);
    expect(repository.updateOwnedNotificationPreferences).toHaveBeenCalledWith(actor.id, { email: false });
  });

  it("rejects roles outside the student and assistant policy", async () => {
    const repository: NotificationPreferenceRepository = {
      getOwnedNotificationPreferences: vi.fn(),
      findOwnedCourseIds: vi.fn().mockResolvedValue([]),
      updateOwnedNotificationPreferences: vi.fn(),
    };

    await expect(getNotificationPreferencesForActor({ id: "ghost-1", role: "ghost" as never }, repository))
      .rejects.toMatchObject({ code: "FORBIDDEN", status: 403 });
    expect(repository.getOwnedNotificationPreferences).not.toHaveBeenCalled();
  });

  it("does not claim an update succeeded for a missing user", async () => {
    const repository: NotificationPreferenceRepository = {
      getOwnedNotificationPreferences: vi.fn(),
      findOwnedCourseIds: vi.fn().mockResolvedValue([]),
      updateOwnedNotificationPreferences: vi.fn().mockResolvedValue(null),
    };

    await expect(updateNotificationPreferencesForActor(actor, { email: false }, repository))
      .rejects.toMatchObject({ code: "NOT_FOUND", status: 404 });
  });

  it("rejects class preference IDs that are not owned by the actor", async () => {
    const repository: NotificationPreferenceRepository = {
      getOwnedNotificationPreferences: vi.fn(),
      findOwnedCourseIds: vi.fn().mockResolvedValue([]),
      updateOwnedNotificationPreferences: vi.fn(),
    };

    await expect(updateNotificationPreferencesForActor(actor, { classes: { "foreign-class": false } }, repository))
      .rejects.toMatchObject({ code: "INVALID_REQUEST", status: 400 });
    expect(repository.findOwnedCourseIds).toHaveBeenCalledWith(actor.id, ["foreign-class"]);
    expect(repository.updateOwnedNotificationPreferences).not.toHaveBeenCalled();
  });

  it("persists class preferences only after verifying ownership", async () => {
    const repository: NotificationPreferenceRepository = {
      getOwnedNotificationPreferences: vi.fn(),
      findOwnedCourseIds: vi.fn().mockResolvedValue(["class-1"]),
      updateOwnedNotificationPreferences: vi.fn().mockResolvedValue({ ...defaultNotificationPreferences, classes: { "class-1": false } }),
    };

    await updateNotificationPreferencesForActor(actor, { classes: { "class-1": false } }, repository);
    expect(repository.updateOwnedNotificationPreferences).toHaveBeenCalledWith(actor.id, { classes: { "class-1": false } });
  });
});
