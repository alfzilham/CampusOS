import { describe, expect, it, vi } from "vitest";
import * as s from "./lecturer-class-service";

const offering = { id: "o1", semesterId: "sem", semesterLabel: "Ganjil", code: "IF1", title: "Algo", section: "A", sks: 3, room: null, capacity: 30, enrolledCount: 10, archived: false, lecturerName: "Dosen", joinCode: "ABCDEFGH", meetings: [], lecturerId: "l1" };
const lecturer = { id: "l1", role: "lecturer" as const };
const other = { id: "l2", role: "lecturer" as const };
const admin = { id: "a1", role: "admin" as const };

function deps(over: Partial<s.LecturerClassRepository> = {}): s.LecturerClassDependencies & { repository: s.LecturerClassRepository } {
  const repository = {
    listOfferings: vi.fn().mockResolvedValue([]), getOffering: vi.fn().mockResolvedValue(offering), updateOffering: vi.fn().mockResolvedValue(undefined),
    setJoinCode: vi.fn().mockResolvedValue(true), listRoster: vi.fn().mockResolvedValue([]), findStudentByNpm: vi.fn().mockResolvedValue("s1"),
    addToRoster: vi.fn().mockResolvedValue({ ok: true, entry: { enrollmentId: "e1" } }), removeFromRoster: vi.fn().mockResolvedValue(true),
    createAnnouncement: vi.fn().mockResolvedValue({ id: "n1" }), listAnnouncements: vi.fn().mockResolvedValue([]), findAnnouncement: vi.fn().mockResolvedValue({ id: "n1", offeringId: "o1", authorId: "l1" }),
    deleteAnnouncement: vi.fn().mockResolvedValue(undefined), notifyEnrolled: vi.fn().mockResolvedValue(10), findAccess: vi.fn().mockResolvedValue({ lecturerId: "l1", enrolled: true }),
    ...over,
  } as s.LecturerClassRepository;
  return { repository, audit: vi.fn().mockResolvedValue(undefined) };
}

describe("class management authorization", () => {
  it("scopes the class list to the lecturer, and to everything for admins", async () => {
    const d = deps();
    await s.listManagedOfferings(lecturer, d);
    expect(d.repository.listOfferings).toHaveBeenLastCalledWith({ lecturerId: "l1" });
    await s.listManagedOfferings(admin, d);
    expect(d.repository.listOfferings).toHaveBeenLastCalledWith({ lecturerId: null });
  });

  it("hides other lecturers' classes and denies students and assistants on every operation", async () => {
    const d = deps();
    for (const op of [() => s.getManagedOffering(other, "o1", d), () => s.getRoster(other, "o1", d), () => s.rotateJoinCode(other, "o1", d), () => s.addStudent(other, "o1", "2211010123", d), () => s.postAnnouncement(other, "o1", { title: "Halo", body: "Isi pengumuman" }, d)]) {
      await expect(op()).rejects.toMatchObject({ status: 404 });
    }
    for (const role of ["student", "assistant"] as const) {
      await expect(s.listManagedOfferings({ id: "x", role }, d)).rejects.toMatchObject({ status: 403 });
      await expect(s.getRoster({ id: "x", role }, "o1", d)).rejects.toMatchObject({ status: 403 });
    }
    expect(d.repository.addToRoster).not.toHaveBeenCalled();
    expect(d.repository.createAnnouncement).not.toHaveBeenCalled();
  });

  it("does not leak the internal lecturer id", async () => {
    expect(await s.getManagedOffering(lecturer, "o1", deps())).not.toHaveProperty("lecturerId");
  });
});

describe("class settings", () => {
  it("updates room and capacity but never below the current roster", async () => {
    const d = deps();
    await s.updateManagedOffering(lecturer, "o1", { room: "R101", capacity: 12 }, d);
    expect(d.repository.updateOffering).toHaveBeenCalledWith("o1", { room: "R101", capacity: 12 });
    await expect(s.updateManagedOffering(lecturer, "o1", { capacity: 5 }, deps())).rejects.toMatchObject({ status: 409 });
    await expect(s.updateManagedOffering(lecturer, "o1", { capacity: null }, deps())).resolves.toBeDefined();
  });

  it("rotates the join code, retrying on a collision, with a readable alphabet", async () => {
    const d = deps({ setJoinCode: vi.fn().mockResolvedValueOnce(false).mockResolvedValueOnce(true) });
    const { joinCode } = await s.rotateJoinCode(lecturer, "o1", d);
    expect(joinCode).toMatch(/^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{8}$/);
    expect(d.repository.setJoinCode).toHaveBeenCalledTimes(2);
    await expect(s.rotateJoinCode(lecturer, "o1", deps({ setJoinCode: vi.fn().mockResolvedValue(false) }))).rejects.toMatchObject({ status: 503 });
  });
});

describe("roster", () => {
  it("adds by NPM and reports unknown, duplicate and full cases", async () => {
    await expect(s.addStudent(lecturer, "o1", "2211010123", deps())).resolves.toMatchObject({ enrollmentId: "e1" });
    await expect(s.addStudent(lecturer, "o1", "1", deps({ findStudentByNpm: vi.fn().mockResolvedValue(null) }))).rejects.toMatchObject({ status: 404 });
    await expect(s.addStudent(lecturer, "o1", "2211010123", deps({ addToRoster: vi.fn().mockResolvedValue({ ok: false, reason: "full" }) }))).rejects.toMatchObject({ status: 409 });
    await expect(s.addStudent(lecturer, "o1", "2211010123", deps({ addToRoster: vi.fn().mockResolvedValue({ ok: false, reason: "duplicate" }) }))).rejects.toMatchObject({ status: 409 });
  });

  it("removes only members of this class", async () => {
    await expect(s.removeStudent(lecturer, "o1", "e1", deps())).resolves.toMatchObject({ status: "dropped" });
    await expect(s.removeStudent(lecturer, "o1", "other-class-enrollment", deps({ removeFromRoster: vi.fn().mockResolvedValue(false) }))).rejects.toMatchObject({ status: 404 });
  });
});

describe("announcements", () => {
  it("posts, notifies enrolled students and survives notification failure", async () => {
    const d = deps();
    await s.postAnnouncement(lecturer, "o1", { title: "Kuis minggu depan", body: "Materi bab 1-3" }, d);
    expect(d.repository.notifyEnrolled).toHaveBeenCalledWith("o1", "Pengumuman IF1: Kuis minggu depan", "Materi bab 1-3");
    const failing = deps({ notifyEnrolled: vi.fn().mockRejectedValue(new Error("db")) });
    await expect(s.postAnnouncement(lecturer, "o1", { title: "Kuis", body: "Materi bab 1-3" }, failing)).resolves.toBeDefined();
  });

  it("is readable by enrolled students, the class lecturer and admins only", async () => {
    await expect(s.listAnnouncements({ id: "s1", role: "student" }, "o1", deps())).resolves.toEqual([]);
    await expect(s.listAnnouncements(admin, "o1", deps())).resolves.toEqual([]);
    await expect(s.listAnnouncements({ id: "s2", role: "student" }, "o1", deps({ findAccess: vi.fn().mockResolvedValue({ lecturerId: "l1", enrolled: false }) }))).rejects.toMatchObject({ status: 404 });
    await expect(s.listAnnouncements(other, "o1", deps())).rejects.toMatchObject({ status: 404 });
    await expect(s.listAnnouncements(lecturer, "nope", deps({ findAccess: vi.fn().mockResolvedValue(null) }))).rejects.toMatchObject({ status: 404 });
  });

  it("deletes only within a class the actor manages", async () => {
    await expect(s.deleteAnnouncement(lecturer, "n1", deps())).resolves.toMatchObject({ deleted: true });
    await expect(s.deleteAnnouncement(other, "n1", deps())).rejects.toMatchObject({ status: 404 });
  });
});
