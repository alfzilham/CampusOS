import { describe, expect, it, vi } from "vitest";
import { calendarInputSchema, contractInputSchema, rpsInputSchema } from "../models/class-docs-schema";
import { createCalendarEvent, deleteCalendarEvent, getContract, getRps, saveContract, saveRps, type ClassDocsDependencies, type ClassDocsRepository } from "./class-docs-service";

const rps = { offeringId: "o1", objectives: "Memahami dasar algoritma", weeks: [{ week: 1, topic: "Pengantar" }], references: [], updatedAt: "x" };

function deps(access: { lecturerId: string | null; enrolled: boolean } | null = { lecturerId: "l1", enrolled: false }, over: Partial<ClassDocsRepository> = {}): ClassDocsDependencies & { repository: ClassDocsRepository } {
  const repository: ClassDocsRepository = {
    findAccess: vi.fn().mockResolvedValue(access),
    getRps: vi.fn().mockResolvedValue(rps), upsertRps: vi.fn().mockResolvedValue(rps),
    getContract: vi.fn().mockResolvedValue(null), upsertContract: vi.fn().mockResolvedValue({}),
    listCalendar: vi.fn().mockResolvedValue([]), createCalendarEvent: vi.fn().mockResolvedValue({ id: "c1" }), deleteCalendarEvent: vi.fn().mockResolvedValue(true),
    ...over,
  };
  return { repository, audit: vi.fn().mockResolvedValue(undefined) };
}

describe("RPS and contract visibility", () => {
  it("is readable by an enrolled student, the class lecturer and admins", async () => {
    await expect(getRps({ id: "s1", role: "student" }, "o1", deps({ lecturerId: "l1", enrolled: true }))).resolves.toBe(rps);
    await expect(getRps({ id: "l1", role: "lecturer" }, "o1", deps())).resolves.toBe(rps);
    await expect(getContract({ id: "a", role: "admin" }, "o1", deps())).resolves.toBeNull();
  });

  it("hides the class from outsiders without revealing it exists", async () => {
    await expect(getRps({ id: "s2", role: "student" }, "o1", deps({ lecturerId: "l1", enrolled: false }))).rejects.toMatchObject({ status: 404 });
    await expect(getRps({ id: "l2", role: "lecturer" }, "o1", deps())).rejects.toMatchObject({ status: 404 });
    await expect(getRps({ id: "s1", role: "student" }, "nope", deps(null))).rejects.toMatchObject({ status: 404 });
  });
});

describe("RPS and contract editing", () => {
  it("lets the class lecturer and admin save, with an audit entry", async () => {
    const d = deps();
    await saveRps({ id: "l1", role: "lecturer" }, "o1", { objectives: "Memahami dasar", weeks: [{ week: 1, topic: "Pengantar" }], references: [] }, d);
    expect(d.repository.upsertRps).toHaveBeenCalledWith("o1", expect.anything(), "l1");
    expect(d.audit).toHaveBeenCalledWith(expect.objectContaining({ action: "rps.saved" }));
    await expect(saveContract({ id: "a", role: "admin" }, "o1", { body: "Kontrak kuliah", grading: [{ component: "UTS", weightPercent: 100 }], minAttendancePercent: 75 }, deps())).resolves.toBeDefined();
  });

  it("rejects other lecturers, students and assistants", async () => {
    const input = { objectives: "Memahami dasar", weeks: [{ week: 1, topic: "Pengantar" }], references: [] };
    await expect(saveRps({ id: "l2", role: "lecturer" }, "o1", input, deps())).rejects.toMatchObject({ status: 404 });
    for (const role of ["student", "assistant"] as const) await expect(saveRps({ id: "x", role }, "o1", input, deps())).rejects.toMatchObject({ status: 403 });
  });

  it("validates content: unique weeks, grading adds to 100, sane lengths", () => {
    expect(rpsInputSchema.safeParse({ objectives: "Memahami dasar", weeks: [{ week: 1, topic: "A1" }, { week: 1, topic: "B1" }] }).success).toBe(false);
    expect(rpsInputSchema.safeParse({ objectives: "pendek", weeks: [{ week: 1, topic: "A1" }] }).success).toBe(false);
    expect(contractInputSchema.safeParse({ body: "Kontrak kuliah", grading: [{ component: "UTS", weightPercent: 60 }] }).success).toBe(false);
    expect(contractInputSchema.safeParse({ body: "Kontrak kuliah", grading: [{ component: "UTS", weightPercent: 60 }, { component: "UAS", weightPercent: 40 }] }).data?.minAttendancePercent).toBe(75);
  });
});

describe("academic calendar", () => {
  it("is managed by admins only", async () => {
    const input = { title: "UTS", kind: "exam" as const, startsOn: "2026-12-14" };
    await expect(createCalendarEvent({ id: "a", role: "admin" }, input, deps())).resolves.toBeDefined();
    for (const role of ["student", "assistant", "lecturer"] as const) {
      await expect(createCalendarEvent({ id: "x", role }, input, deps())).rejects.toMatchObject({ status: 403 });
      await expect(deleteCalendarEvent({ id: "x", role }, "c1", deps())).rejects.toMatchObject({ status: 403 });
    }
    await expect(deleteCalendarEvent({ id: "a", role: "admin" }, "c1", deps(undefined, { deleteCalendarEvent: vi.fn().mockResolvedValue(false) }))).rejects.toMatchObject({ status: 404 });
  });

  it("validates date ranges", () => {
    expect(calendarInputSchema.safeParse({ title: "Libur", startsOn: "2026-12-25", endsOn: "2026-12-24" }).success).toBe(false);
    expect(calendarInputSchema.safeParse({ title: "Libur", startsOn: "2026-13-45" }).success).toBe(false);
    expect(calendarInputSchema.safeParse({ title: "Libur", startsOn: "2026-12-25" }).data?.kind).toBe("academic");
  });
});
