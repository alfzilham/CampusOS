import { describe, expect, it, vi } from "vitest";
import { getStudentProfile, saveStudentProfile, type StudentProfileRepository } from "./student-profile-service";
import { studentProfileInputSchema } from "../models/student-profile-schema";

const dto = { npm: "2211010123", studyProgram: "Informatika", cohort: 2022, updatedAt: "2026-12-09T00:00:00.000Z" };
const repo = (): StudentProfileRepository => ({
  findOwned: vi.fn().mockResolvedValue(dto),
  upsertOwned: vi.fn().mockResolvedValue({ ok: true, profile: dto }),
});

describe("student profile service", () => {
  it("reads and writes only the actor's own profile", async () => {
    const repository = repo();
    await getStudentProfile({ id: "u1", role: "student" }, repository);
    await saveStudentProfile({ id: "u1", role: "assistant" }, { npm: "2211010123", studyProgram: "Informatika", cohort: 2022 }, repository);
    expect(repository.findOwned).toHaveBeenCalledWith("u1");
    expect(repository.upsertOwned).toHaveBeenCalledWith("u1", expect.objectContaining({ npm: "2211010123" }));
  });

  it("denies lecturers and admins", async () => {
    for (const role of ["lecturer", "admin"] as const) {
      await expect(getStudentProfile({ id: "u", role }, repo())).rejects.toMatchObject({ status: 403 });
    }
  });

  it("maps a taken NPM to a 409 conflict", async () => {
    const repository = { ...repo(), upsertOwned: vi.fn().mockResolvedValue({ ok: false, reason: "npm-taken" }) };
    await expect(saveStudentProfile({ id: "u1", role: "student" }, { npm: "2211010123", studyProgram: "IF", cohort: 2022 }, repository))
      .rejects.toMatchObject({ code: "CONFLICT", status: 409 });
  });
});

describe("student profile schema", () => {
  it("validates NPM, program and cohort and rejects unknown keys", () => {
    expect(studentProfileInputSchema.safeParse({ npm: " 2211010123 ", studyProgram: " Informatika ", cohort: 2022 }).data)
      .toEqual({ npm: "2211010123", studyProgram: "Informatika", cohort: 2022 });
    for (const bad of [{ npm: "12ab56", studyProgram: "IF", cohort: 2022 }, { npm: "123", studyProgram: "IF", cohort: 2022 }, { npm: "2211010123", studyProgram: "I", cohort: 2022 }, { npm: "2211010123", studyProgram: "IF", cohort: 1999 }, { npm: "2211010123", studyProgram: "IF", cohort: 2022, role: "admin" }]) {
      expect(studentProfileInputSchema.safeParse(bad).success).toBe(false);
    }
  });
});
