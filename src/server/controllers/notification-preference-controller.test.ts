import { describe, expect, it, vi } from "vitest";
import { defaultNotificationPreferences } from "../models/notification-preference-schema";
import { createNotificationPreferenceControllers } from "./notification-preference-controller";
import type { NotificationPreferenceRepository } from "../services/notification-preference-service";

const actor = { id: "student-1", role: "student" };
const readBody = (response: Response) => response.json() as Promise<{ data?: unknown; error?: { code?: string } }>;

function repository(): NotificationPreferenceRepository {
  return {
    getOwnedNotificationPreferences: vi.fn().mockResolvedValue(defaultNotificationPreferences),
    findOwnedCourseIds: vi.fn().mockResolvedValue([]),
    updateOwnedNotificationPreferences: vi.fn().mockImplementation(async (_ownerId, patch) => ({ ...defaultNotificationPreferences, ...patch })),
  };
}

describe("notification preference controllers", () => {
  it("requires the read scope and returns the authenticated owner's preferences", async () => {
    const repo = repository();
    const getActor = vi.fn().mockResolvedValue(actor);
    const controllers = createNotificationPreferenceControllers({ getActor, assertMutationOrigin: vi.fn(), repository: repo });

    const response = await controllers.get(new Request("http://local/api/v1/me/notification-preferences"));
    const result = await readBody(response);

    expect(response.status).toBe(200);
    expect(getActor).toHaveBeenCalledWith(expect.any(Request), ["notifications:read"]);
    expect(result.data).toEqual(defaultNotificationPreferences);
    expect(repo.getOwnedNotificationPreferences).toHaveBeenCalledWith(actor.id);
  });

  it("requires origin validation and write scope for updates", async () => {
    const repo = repository();
    const assertMutationOrigin = vi.fn();
    const getActor = vi.fn().mockResolvedValue(actor);
    const controllers = createNotificationPreferenceControllers({ getActor, assertMutationOrigin, repository: repo });

    const response = await controllers.patch(new Request("http://local/api/v1/me/notification-preferences", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: false }),
    }));
    const result = await readBody(response);

    expect(response.status).toBe(200);
    expect(assertMutationOrigin).toHaveBeenCalledOnce();
    expect(getActor).toHaveBeenCalledWith(expect.any(Request), ["notifications:write"]);
    expect(repo.updateOwnedNotificationPreferences).toHaveBeenCalledWith(actor.id, { email: false });
    expect(result.data).toEqual({ ...defaultNotificationPreferences, email: false });
  });

  it("rejects unknown fields and does not write", async () => {
    const repo = repository();
    const controllers = createNotificationPreferenceControllers({ getActor: vi.fn().mockResolvedValue(actor), assertMutationOrigin: vi.fn(), repository: repo });

    const response = await controllers.patch(new Request("http://local/api/v1/me/notification-preferences", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: false, ownerId: "other" }),
    }));
    const result = await readBody(response);

    expect(response.status).toBe(400);
    expect(result.error?.code).toBe("INVALID_REQUEST");
    expect(repo.updateOwnedNotificationPreferences).not.toHaveBeenCalled();
  });

  it("rejects oversized and malformed bodies before updating", async () => {
    const repo = repository();
    const controllers = createNotificationPreferenceControllers({ getActor: vi.fn().mockResolvedValue(actor), assertMutationOrigin: vi.fn(), repository: repo });

    const oversized = await controllers.patch(new Request("http://local/api/v1/me/notification-preferences", {
      method: "PATCH",
      headers: { "content-length": "70000" },
      body: "{}",
    }));
    expect(oversized.status).toBe(413);
    expect((await readBody(oversized)).error?.code).toBe("PAYLOAD_TOO_LARGE");

    const malformed = await controllers.patch(new Request("http://local/api/v1/me/notification-preferences", { method: "PATCH", body: "{" }));
    expect(malformed.status).toBe(400);
    expect((await readBody(malformed)).error?.code).toBe("INVALID_REQUEST");
    expect(repo.updateOwnedNotificationPreferences).not.toHaveBeenCalled();
  });

  it("rejects unauthenticated requests", async () => {
    const repo = repository();
    const controllers = createNotificationPreferenceControllers({ getActor: vi.fn().mockResolvedValue(null), assertMutationOrigin: vi.fn(), repository: repo });

    const response = await controllers.get(new Request("http://local/api/v1/me/notification-preferences"));
    expect(response.status).toBe(401);
    expect(repo.getOwnedNotificationPreferences).not.toHaveBeenCalled();
  });
});
