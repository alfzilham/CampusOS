import { describe, expect, it, vi } from "vitest";
import { letterForScore, parseMeetings, TEMPLATES, IMPORT_TYPES } from "../models/import-schema";
import { ImportRowError, offeringKey, runImport, type ImportDependencies, type ImportRepository } from "./import-service";

const admin = { id: "a1", role: "admin" as const };

function deps(over: Partial<ImportRepository> = {}): ImportDependencies & { repository: ImportRepository } {
  const repository: ImportRepository = {
    findSemesters: vi.fn().mockResolvedValue(new Map([["2027-1", "sem1"]])),
    findLecturers: vi.fn().mockResolvedValue(new Map([["dosen@kampus.ac.id", "l1"]])),
    findStudents: vi.fn().mockResolvedValue(new Map([["2211010123", "s1"]])),
    findOfferings: vi.fn().mockResolvedValue(new Map([[offeringKey("sem1", "IF101", "A"), "o1"]])),
    findEnrollments: vi.fn().mockResolvedValue(new Set(["o1|s1"])),
    commit: vi.fn().mockResolvedValue({ created: 1, updated: 0 }),
    ...over,
  };
  return { repository, audit: vi.fn().mockResolvedValue(undefined) };
}

describe("import authorization and limits", () => {
  it("is admin only", async () => {
    for (const role of ["student", "assistant", "lecturer"] as const) await expect(runImport({ id: "x", role }, "finance", TEMPLATES.finance, true, deps())).rejects.toMatchObject({ status: 403 });
  });

  it("rejects oversized files, empty files, bad headers and too many rows", async () => {
    await expect(runImport(admin, "finance", "a".repeat(2 * 1024 * 1024 + 1), true, deps())).rejects.toMatchObject({ status: 413 });
    await expect(runImport(admin, "finance", "", true, deps())).rejects.toMatchObject({ status: 400 });
    await expect(runImport(admin, "finance", "npm,description\n1,2\n", true, deps())).rejects.toMatchObject({ message: expect.stringContaining("amount_idr") });
    await expect(runImport(admin, "finance", "npm,description,amount_idr,evil\n1,2,3,4\n", true, deps())).rejects.toMatchObject({ message: expect.stringContaining("evil") });
    await expect(runImport(admin, "finance", "npm,description,amount_idr\n", true, deps())).rejects.toMatchObject({ message: expect.stringContaining("baris data") });
    const many = "npm,description,amount_idr\n" + "2211010123,UKT,1\n".repeat(2001);
    await expect(runImport(admin, "finance", many, true, deps())).rejects.toMatchObject({ message: expect.stringContaining("2000") });
  });
});

describe("row validation", () => {
  it("reports every bad row with its line number and commits nothing", async () => {
    const d = deps();
    const csv = "npm,description,amount_idr,status\n2211010123,UKT,100,billed\nabc,UKT,100,billed\n2211010123,,-5,weird\n";
    const outcome = await runImport(admin, "finance", csv, false, d);
    expect(outcome.committed).toBe(false);
    expect(outcome.errors.map((e) => e.row)).toEqual([3, 4]);
    expect(outcome.errors[0].message).toContain("npm");
    expect(d.repository.commit).not.toHaveBeenCalled();
  });

  it("reports ragged rows", async () => {
    const outcome = await runImport(admin, "enrollments", "semester_code,course_code,npm\n2027-1,IF101\n", true, deps());
    expect(outcome.errors[0]).toMatchObject({ row: 2 });
  });
});

describe("reference resolution", () => {
  it("reports unknown semesters, lecturers and students per row", async () => {
    const d = deps({ findSemesters: vi.fn().mockResolvedValue(new Map()) });
    const missingSemester = await runImport(admin, "offerings", "semester_code,course_code,title,sks\n2099-1,IF101,Algo,3\n", true, d);
    expect(missingSemester.errors[0].message).toContain("2099-1");
    const lecturer = await runImport(admin, "offerings", "semester_code,course_code,title,sks,lecturer_email\n2027-1,IF101,Algo,3,tidakada@kampus.ac.id\n", true, deps());
    expect(lecturer.errors[0].message).toContain("tidakada@kampus.ac.id");
    const student = await runImport(admin, "finance", "npm,description,amount_idr\n999999,UKT,1\n", true, deps());
    expect(student.errors[0].message).toContain("999999");
  });

  it("requires grades to belong to enrolled students and rejects duplicates in the file", async () => {
    const notEnrolled = await runImport(admin, "grades", "semester_code,course_code,npm,score\n2027-1,IF101,2211010123,88\n", true, deps({ findEnrollments: vi.fn().mockResolvedValue(new Set()) }));
    expect(notEnrolled.errors[0].message).toContain("tidak terdaftar");
    const dup = await runImport(admin, "enrollments", "semester_code,course_code,npm\n2027-1,IF101,2211010123\n2027-1,IF101,2211010123\n", true, deps());
    expect(dup.errors[0]).toMatchObject({ row: 3 });
    expect(dup.errors[0].message).toContain("baris 2");
    const unknownClass = await runImport(admin, "enrollments", "semester_code,course_code,npm\n2027-1,XX999,2211010123\n", true, deps());
    expect(unknownClass.errors[0].message).toContain("XX999");
  });
});

describe("dry run and commit", () => {
  it("validates with a dry run without auditing, then commits and audits", async () => {
    const csv = "npm,description,amount_idr\n2211010123,UKT,6500000\n";
    const d = deps();
    const dry = await runImport(admin, "finance", csv, true, d);
    expect(dry).toMatchObject({ dryRun: true, committed: false, created: 1, errorCount: 0 });
    expect(d.repository.commit).toHaveBeenCalledWith(expect.objectContaining({ type: "finance" }), true);
    expect(d.audit).not.toHaveBeenCalled();
    const done = await runImport(admin, "finance", csv, false, d);
    expect(done).toMatchObject({ committed: true, created: 1 });
    expect(d.audit).toHaveBeenCalledWith(expect.objectContaining({ action: "import.completed", metadata: expect.objectContaining({ type: "finance", rows: 1 }) }));
  });

  it("turns a row error from the commit into a reported error and does not audit", async () => {
    const d = deps({ commit: vi.fn().mockRejectedValue(new ImportRowError(2, "kelas sudah penuh")) });
    const outcome = await runImport(admin, "enrollments", "semester_code,course_code,npm\n2027-1,IF101,2211010123\n", false, d);
    expect(outcome).toMatchObject({ committed: false, errors: [{ row: 2, message: "kelas sudah penuh" }] });
    expect(d.audit).not.toHaveBeenCalled();
  });

  it("derives letters and points for grades and keeps T without points", async () => {
    const d = deps();
    await runImport(admin, "grades", "semester_code,course_code,npm,score,published\n2027-1,IF101,2211010123,88,true\n", true, d);
    expect(d.repository.commit).toHaveBeenCalledWith(expect.objectContaining({ items: [expect.objectContaining({ letter: "A", points: 4, published: true, score: 88 })] }), true);
    const t = deps();
    await runImport(admin, "grades", "semester_code,course_code,npm,letter\n2027-1,IF101,2211010123,t\n", true, t);
    expect(t.repository.commit).toHaveBeenCalledWith(expect.objectContaining({ items: [expect.objectContaining({ letter: "T", points: null, score: null, published: false })] }), true);
  });
});

describe("schemas and templates", () => {
  it("every shipped template imports cleanly (header and example row)", async () => {
    const d = deps({ findSemesters: vi.fn().mockResolvedValue(new Map([["2027-1", "sem1"]])), findOfferings: vi.fn().mockResolvedValue(new Map([[offeringKey("sem1", "IF101", "A"), "o1"]])) });
    for (const type of IMPORT_TYPES) {
      const outcome = await runImport(admin, type, TEMPLATES[type], true, d);
      expect(outcome.errors, type).toEqual([]);
    }
  });

  it("parses meetings and rejects malformed ones", () => {
    expect(parseMeetings("1 08:00-09:40 R101 kuliah; 3 10:00-12:00 Lab2 praktikum")).toEqual([
      { weekday: 1, startMinute: 480, endMinute: 580, room: "R101", kind: "KULIAH" },
      { weekday: 3, startMinute: 600, endMinute: 720, room: "Lab2", kind: "PRAKTIKUM" },
    ]);
    expect(parseMeetings("2 13:00-14:40 praktikum")[0]).toMatchObject({ room: null, kind: "PRAKTIKUM" });
    for (const bad of ["8 08:00-09:00", "1 09:00-08:00", "1 08:00", "x", "1 25:00-26:00"]) expect(() => parseMeetings(bad)).toThrow();
  });

  it("maps scores to the 4.0 scale", () => {
    expect([100, 85, 84, 80, 70, 65, 55, 40, 39, 0].map(letterForScore)).toEqual(["A", "A", "AB", "AB", "B", "BC", "C", "D", "E", "E"]);
  });
});
