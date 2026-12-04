import { describe, expect, it, vi } from "vitest";
import { createNotificationControllers } from "./notification-controller";
import type { NotificationRepository } from "../services/notification-service";

const actor = { id: "student-1", role: "student" };
interface TestBody { data?: unknown; error?: { code?: string }; meta?: { pagination?: unknown } }
const body = (response: Response) => response.json() as Promise<TestBody>;

describe("notification controllers", () => {
  it("validates list filters and forwards the owner plus pagination", async () => {
    const listOwnedNotifications = vi.fn().mockResolvedValue({ items: [], total: 0 });
    const repository: NotificationRepository = {
      listOwnedNotifications,
      updateOwnedNotificationReadState: vi.fn(),
      markAllOwnedNotificationsRead: vi.fn(),
    };
    const getActor = vi.fn().mockResolvedValue(actor);
    const controllers = createNotificationControllers({ getActor, assertMutationOrigin: vi.fn(), repository });

    const response = await controllers.list(new Request("http://local/api/v1/notifications?page=2&limit=5&unreadOnly=true"));
    const result = await body(response);

    expect(response.status).toBe(200);
    expect(getActor).toHaveBeenCalledWith(expect.any(Request), ["notifications:read"]);
    expect(listOwnedNotifications).toHaveBeenCalledWith(actor.id, { page: 2, limit: 5, unreadOnly: true });
    expect(result.meta?.pagination).toEqual({ page: 2, limit: 5, total: 0, totalPages: 0 });
  });

  it("rejects invalid pagination before querying", async () => {
    const repository: NotificationRepository = {
      listOwnedNotifications: vi.fn(),
      updateOwnedNotificationReadState: vi.fn(),
      markAllOwnedNotificationsRead: vi.fn(),
    };
    const controllers = createNotificationControllers({ getActor: vi.fn().mockResolvedValue(actor), assertMutationOrigin: vi.fn(), repository });

    const response = await controllers.list(new Request("http://local/api/v1/notifications?limit=0"));
    const result = await body(response);

    expect(response.status).toBe(400);
    expect(result.error?.code).toBe("INVALID_REQUEST");
    expect(repository.listOwnedNotifications).not.toHaveBeenCalled();
  });

  it("requires same-origin validation and write scope for read-state updates", async () => {
    const updateOwnedNotificationReadState = vi.fn().mockResolvedValue({ id: "n1", read: true, readAt: "2026-12-03T00:00:00.000Z" });
    const assertMutationOrigin = vi.fn();
    const getActor = vi.fn().mockResolvedValue(actor);
    const repository: NotificationRepository = {
      listOwnedNotifications: vi.fn(),
      updateOwnedNotificationReadState,
      markAllOwnedNotificationsRead: vi.fn(),
    };
    const controllers = createNotificationControllers({ getActor, assertMutationOrigin, repository });

    const response = await controllers.updateReadState(
      new Request("http://local/api/v1/notifications/n1", { method: "PATCH", body: JSON.stringify({ read: true }) }),
      "n1",
    );

    expect(response.status).toBe(200);
    expect(assertMutationOrigin).toHaveBeenCalledOnce();
    expect(getActor).toHaveBeenCalledWith(expect.any(Request), ["notifications:write"]);
    expect(updateOwnedNotificationReadState).toHaveBeenCalledWith(actor.id, "n1", true);
  });

  it("rejects invalid update bodies and does not call the repository", async () => {
    const repository: NotificationRepository = {
      listOwnedNotifications: vi.fn(),
      updateOwnedNotificationReadState: vi.fn(),
      markAllOwnedNotificationsRead: vi.fn(),
    };
    const controllers = createNotificationControllers({ getActor: vi.fn().mockResolvedValue(actor), assertMutationOrigin: vi.fn(), repository });

    const response = await controllers.updateReadState(
      new Request("http://local/api/v1/notifications/n1", { method: "PATCH", body: JSON.stringify({ read: true, ownerId: "other" }) }),
      "n1",
    );

    expect(response.status).toBe(400);
    expect(repository.updateOwnedNotificationReadState).not.toHaveBeenCalled();
  });

  it("returns 400 for malformed JSON instead of an internal error", async () => {
    const repository: NotificationRepository = {
      listOwnedNotifications: vi.fn(),
      updateOwnedNotificationReadState: vi.fn(),
      markAllOwnedNotificationsRead: vi.fn(),
    };
    const controllers = createNotificationControllers({ getActor: vi.fn().mockResolvedValue(actor), assertMutationOrigin: vi.fn(), repository });
    const response = await controllers.updateReadState(
      new Request("http://local/api/v1/notifications/n1", { method: "PATCH", body: "{" }),
      "n1",
    );

    expect(response.status).toBe(400);
    expect((await body(response)).error?.code).toBe("INVALID_REQUEST");
    expect(repository.updateOwnedNotificationReadState).not.toHaveBeenCalled();
  });

  it("marks all unread records for the authenticated owner", async () => {
    const markAllOwnedNotificationsRead = vi.fn().mockResolvedValue(4);
    const repository: NotificationRepository = {
      listOwnedNotifications: vi.fn(),
      updateOwnedNotificationReadState: vi.fn(),
      markAllOwnedNotificationsRead,
    };
    const getActor = vi.fn().mockResolvedValue(actor);
    const controllers = createNotificationControllers({ getActor, assertMutationOrigin: vi.fn(), repository });

    const response = await controllers.markAllRead(new Request("http://local/api/v1/notifications/read-all", { method: "POST" }));
    const result = await body(response);

    expect(response.status).toBe(200);
    expect(result.data).toEqual({ updated: 4 });
    expect(getActor).toHaveBeenCalledWith(expect.any(Request), ["notifications:write"]);
    expect(markAllOwnedNotificationsRead).toHaveBeenCalledWith(actor.id);
  });
});
