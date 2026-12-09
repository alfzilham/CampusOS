import { describe, expect, it, vi } from "vitest";
import {
  listNotificationsForActor,
  markAllNotificationsReadForActor,
  updateNotificationReadStateForActor,
} from "./notification-service";
import type { NotificationRepository } from "./notification-service";

const actor = { id: "student-1", role: "student" };
const query = { page: 2, limit: 10, unreadOnly: true };

describe("notification service", () => {
  it("lists only notifications for the authenticated owner", async () => {
    const repository: NotificationRepository = {
      listOwnedNotifications: vi.fn().mockResolvedValue({ items: [], total: 0 }),
      updateOwnedNotificationReadState: vi.fn(),
      markAllOwnedNotificationsRead: vi.fn(),
    };

    await listNotificationsForActor(actor, query, repository);

    expect(repository.listOwnedNotifications).toHaveBeenCalledWith(actor.id, query);
  });

  it("updates read state through the authenticated owner and notification id", async () => {
    const repository: NotificationRepository = {
      listOwnedNotifications: vi.fn(),
      updateOwnedNotificationReadState: vi.fn().mockResolvedValue({ id: "n1", read: true, readAt: "2026-12-03T00:00:00.000Z" }),
      markAllOwnedNotificationsRead: vi.fn(),
    };

    await updateNotificationReadStateForActor(actor, "n1", true, repository);

    expect(repository.updateOwnedNotificationReadState).toHaveBeenCalledWith(actor.id, "n1", true);
  });

  it("does not reveal another owner's notification", async () => {
    const repository: NotificationRepository = {
      listOwnedNotifications: vi.fn(),
      updateOwnedNotificationReadState: vi.fn().mockResolvedValue(null),
      markAllOwnedNotificationsRead: vi.fn(),
    };

    await expect(updateNotificationReadStateForActor(actor, "foreign", true, repository))
      .rejects.toMatchObject({ code: "NOT_FOUND", status: 404 });
    expect(repository.updateOwnedNotificationReadState).toHaveBeenCalledWith(actor.id, "foreign", true);
  });

  it("marks all records only for the authenticated owner", async () => {
    const repository: NotificationRepository = {
      listOwnedNotifications: vi.fn(),
      updateOwnedNotificationReadState: vi.fn(),
      markAllOwnedNotificationsRead: vi.fn().mockResolvedValue(3),
    };

    await expect(markAllNotificationsReadForActor(actor, repository)).resolves.toBe(3);
    expect(repository.markAllOwnedNotificationsRead).toHaveBeenCalledWith(actor.id);
  });

  it("rejects roles outside the student and assistant policy", async () => {
    const repository: NotificationRepository = {
      listOwnedNotifications: vi.fn(),
      updateOwnedNotificationReadState: vi.fn(),
      markAllOwnedNotificationsRead: vi.fn(),
    };

    await expect(listNotificationsForActor({ id: "ghost-1", role: "ghost" as never }, query, repository))
      .rejects.toMatchObject({ code: "FORBIDDEN", status: 403 });
    expect(repository.listOwnedNotifications).not.toHaveBeenCalled();
  });
});
