import { describe, expect, it, vi } from "vitest";
import { createAttendanceControllers } from "./attendance-controllers";

function make(role: "student" | "lecturer" = "student") {
  const repository = {
    findOfferingOwner: vi.fn().mockResolvedValue({ id: "o1", lecturerId: "u1" }),
    createSession: vi.fn().mockImplementation(async (i) => ({ id: i.id, offeringId: "o1", meetingNumber: i.meetingNumber, opensAt: i.opensAt.toISOString(), closesAt: i.closesAt.toISOString(), closedAt: null })),
    findSession: vi.fn().mockResolvedValue(null), closeSession: vi.fn(), isEnrolled: vi.fn(), recordPresent: vi.fn(), summarize: vi.fn().mockResolvedValue([]),
    isAssignedAssistant: vi.fn().mockResolvedValue(false), listSessions: vi.fn().mockResolvedValue([]), sessionRoster: vi.fn().mockResolvedValue([]), upsertMark: vi.fn(),
  };
  const getActor = vi.fn().mockResolvedValue({ id: "u1", role });
  const controllers = createAttendanceControllers({ getActor, assertMutationOrigin: vi.fn() }, { repository, audit: vi.fn().mockResolvedValue(undefined) });
  return { controllers, repository, getActor };
}
const post = (body: unknown) => new Request("http://local/x", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

describe("attendance controllers", () => {
  it("uses the mobile-capable scopes for student actions and a web-only scope for lecturers", async () => {
    const { controllers, getActor } = make();
    await controllers.own(new Request("http://local/x"));
    expect(getActor).toHaveBeenLastCalledWith(expect.any(Request), ["academic:read"]);
    await controllers.checkIn(post({ token: "bad-token-value" }));
    expect(getActor).toHaveBeenLastCalledWith(expect.any(Request), ["academic:write"]);
    await controllers.qr(new Request("http://local/x"), { sessionId: "s" });
    expect(getActor).toHaveBeenLastCalledWith(expect.any(Request), ["staff:web"]);
  });

  it("answers a bad QR token with a generic 400 and rejects extra body keys", async () => {
    const { controllers } = make();
    expect((await controllers.checkIn(post({ token: "not-a-valid-qr-token" }))).status).toBe(400);
    expect((await controllers.checkIn(post({ token: "not-a-valid-qr-token", studentId: "x" }))).status).toBe(400);
    expect((await controllers.checkIn(post({}))).status).toBe(400);
  });

  it("lets the class lecturer create a session and validates the body", async () => {
    const { controllers, repository } = make("lecturer");
    const ok = await controllers.createSession(post({ meetingNumber: 3, durationMinutes: 20 }), { offeringId: "o1" });
    expect(ok.status).toBe(200);
    expect(repository.createSession).toHaveBeenCalledWith(expect.objectContaining({ meetingNumber: 3, createdById: "u1" }));
    expect((await controllers.createSession(post({ meetingNumber: 0 }), { offeringId: "o1" })).status).toBe(400);
    expect((await controllers.createSession(post({ meetingNumber: 1, durationMinutes: 1000 }), { offeringId: "o1" })).status).toBe(400);
  });

  it("denies students on lecturer endpoints", async () => {
    const { controllers, repository } = make("student");
    expect((await controllers.createSession(post({ meetingNumber: 1 }), { offeringId: "o1" })).status).toBe(403);
    expect((await controllers.qr(new Request("http://local/x"), { sessionId: "s" })).status).toBe(403);
    expect(repository.createSession).not.toHaveBeenCalled();
  });
});
