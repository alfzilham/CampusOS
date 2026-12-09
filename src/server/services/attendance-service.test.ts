import { describe, expect, it, vi } from "vitest";
import { attendancePercentage, checkIn, closeAttendanceSession, createAttendanceSession, getOwnAttendance, getQrToken, type AttendanceDependencies, type AttendanceRepository, type SessionRecord } from "./attendance-service";
import { createQrToken } from "./attendance-token";

const now = new Date("2026-12-10T05:00:00.000Z");
const lecturer = { id: "l1", role: "lecturer" as const };
const student = { id: "s1", role: "student" as const };
const session: SessionRecord = { id: "sess1", offeringId: "o1", meetingNumber: 1, opensAt: "2026-12-10T04:55:00.000Z", closesAt: "2026-12-10T05:30:00.000Z", closedAt: null, lecturerId: "l1", qrSecret: "secret-secret-secret-secret-secret-1" };

function deps(over: Partial<AttendanceRepository> = {}): AttendanceDependencies & { repository: AttendanceRepository } {
  const repository: AttendanceRepository = {
    findOfferingOwner: vi.fn().mockResolvedValue({ id: "o1", lecturerId: "l1" }),
    createSession: vi.fn().mockImplementation(async (i) => ({ id: i.id, offeringId: i.offeringId, meetingNumber: i.meetingNumber, opensAt: i.opensAt.toISOString(), closesAt: i.closesAt.toISOString(), closedAt: null })),
    findSession: vi.fn().mockResolvedValue(session),
    closeSession: vi.fn().mockResolvedValue(undefined),
    isEnrolled: vi.fn().mockResolvedValue(true),
    recordPresent: vi.fn().mockResolvedValue({ created: true, markedAt: now }),
    summarize: vi.fn().mockResolvedValue([]),
    ...over,
  };
  return { repository, audit: vi.fn().mockResolvedValue(undefined), now: () => now, newId: () => "sess1" };
}
const tokenFor = (at = now) => createQrToken(session.qrSecret, "sess1", at).token;

describe("staff session management", () => {
  it("lets the class lecturer open a session and audits it", async () => {
    const d = deps();
    const created = await createAttendanceSession(lecturer, "o1", { meetingNumber: 1, durationMinutes: 30 }, d);
    expect(created.closesAt).toBe("2026-12-10T05:30:00.000Z");
    expect(d.audit).toHaveBeenCalledWith(expect.objectContaining({ action: "attendance.session_opened" }));
  });

  it("hides other lecturers' classes and denies students and assistants", async () => {
    await expect(createAttendanceSession({ id: "l2", role: "lecturer" }, "o1", { meetingNumber: 1, durationMinutes: 30 }, deps())).rejects.toMatchObject({ status: 404 });
    await expect(createAttendanceSession(student, "o1", { meetingNumber: 1, durationMinutes: 30 }, deps())).rejects.toMatchObject({ status: 403 });
    await expect(createAttendanceSession({ id: "a1", role: "assistant" }, "o1", { meetingNumber: 1, durationMinutes: 30 }, deps())).rejects.toMatchObject({ status: 403 });
    await expect(createAttendanceSession({ id: "ad", role: "admin" }, "o1", { meetingNumber: 1, durationMinutes: 30 }, deps())).resolves.toBeDefined();
  });

  it("rejects a duplicate meeting", async () => {
    await expect(createAttendanceSession(lecturer, "o1", { meetingNumber: 1, durationMinutes: 30 }, deps({ createSession: vi.fn().mockResolvedValue(null) }))).rejects.toMatchObject({ status: 409 });
  });

  it("issues a QR token only to the owner while the session is open, and closes idempotently", async () => {
    const d = deps();
    expect((await getQrToken(lecturer, "sess1", d)).token).toContain("sess1.");
    await expect(getQrToken({ id: "l2", role: "lecturer" }, "sess1", d)).rejects.toMatchObject({ status: 404 });
    await expect(getQrToken(lecturer, "sess1", deps({ findSession: vi.fn().mockResolvedValue({ ...session, closedAt: "x" }) }))).rejects.toMatchObject({ status: 409 });
    await closeAttendanceSession(lecturer, "sess1", d);
    expect(d.repository.closeSession).toHaveBeenCalledTimes(1);
    const closed = deps({ findSession: vi.fn().mockResolvedValue({ ...session, closedAt: "x" }) });
    await closeAttendanceSession(lecturer, "sess1", closed);
    expect(closed.repository.closeSession).not.toHaveBeenCalled();
  });
});

describe("student check-in", () => {
  it("marks an enrolled student present once and is idempotent", async () => {
    const d = deps();
    await expect(checkIn(student, tokenFor(), d)).resolves.toMatchObject({ status: "present", alreadyChecked: false });
    expect(d.audit).toHaveBeenCalledWith(expect.objectContaining({ action: "attendance.check_in" }));
    const again = deps({ recordPresent: vi.fn().mockResolvedValue({ created: false, markedAt: now }) });
    await expect(checkIn(student, tokenFor(), again)).resolves.toMatchObject({ alreadyChecked: true });
    expect(again.audit).not.toHaveBeenCalled();
  });

  it("rejects forged, stale, malformed and unknown-session tokens identically", async () => {
    const stale = tokenFor(new Date(now.getTime() - 5 * 60_000));
    const forged = tokenFor().slice(0, -3) + "AAA";
    for (const token of [stale, forged, "garbage-token-value", "nope.1.sig-value-here"]) {
      await expect(checkIn(student, token, deps())).rejects.toMatchObject({ status: 400 });
    }
    await expect(checkIn(student, tokenFor(), deps({ findSession: vi.fn().mockResolvedValue(null) }))).rejects.toMatchObject({ status: 400 });
  });

  it("requires an open window and enrollment", async () => {
    await expect(checkIn(student, tokenFor(), deps({ findSession: vi.fn().mockResolvedValue({ ...session, closedAt: "2026-12-10T05:00:00.000Z" }) }))).rejects.toMatchObject({ status: 409 });
    await expect(checkIn(student, tokenFor(), deps({ findSession: vi.fn().mockResolvedValue({ ...session, opensAt: "2026-12-10T06:00:00.000Z", closesAt: "2026-12-10T07:00:00.000Z" }) }))).rejects.toMatchObject({ status: 409 });
    const notEnrolled = deps({ isEnrolled: vi.fn().mockResolvedValue(false) });
    await expect(checkIn(student, tokenFor(), notEnrolled)).rejects.toMatchObject({ status: 403 });
    expect(notEnrolled.repository.recordPresent).not.toHaveBeenCalled();
  });

  it("is for students and assistants only", async () => {
    await expect(checkIn(lecturer, tokenFor(), deps())).rejects.toMatchObject({ status: 403 });
  });
});

describe("own attendance", () => {
  it("reads only the actor's summary", async () => {
    const d = deps();
    await getOwnAttendance(student, { offeringId: "o1" }, d);
    expect(d.repository.summarize).toHaveBeenCalledWith("s1", "o1", now);
    expect(attendancePercentage(0, 0)).toBeNull();
    expect(attendancePercentage(8, 6)).toBe(75);
  });
});
