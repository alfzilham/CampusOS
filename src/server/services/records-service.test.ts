import { describe, expect, it, vi } from "vitest";
import type { GradeRow } from "../models/records-schema";
import { buildKhs, getFinance, getKhs, getStudentCard, type RecordsRepository } from "./records-service";

const row = (over: Partial<GradeRow>): GradeRow => ({ enrollmentId: "e", semesterId: "s1", semesterCode: "2026-1", semesterLabel: "Ganjil 2026/2027", code: "IF1", title: "T", sks: 3, score: 90, letter: "A", points: 4, ...over });
const student = { id: "s1", role: "student" as const };

function repo(over: Partial<RecordsRepository> = {}): RecordsRepository {
  return {
    listPublishedGrades: vi.fn().mockResolvedValue([]),
    findCard: vi.fn().mockResolvedValue({ name: "Budi", profile: { npm: "2211010123", studyProgram: "Informatika", cohort: 2022 }, activeSemester: { label: "Ganjil 2026/2027", endsOn: "2027-02-28" }, enrolledNow: true }),
    listFinance: vi.fn().mockResolvedValue({ items: [], total: 0 }),
    sumOutstanding: vi.fn().mockResolvedValue(1500000),
    ...over,
  };
}

describe("KHS", () => {
  it("weights IPS and IPK by SKS and ignores grades without points", () => {
    const khs = buildKhs([
      row({ enrollmentId: "a", sks: 3, points: 4 }),
      row({ enrollmentId: "b", sks: 2, points: 3, letter: "B" }),
      row({ enrollmentId: "c", sks: 4, points: null, letter: "T", score: null }),
      row({ enrollmentId: "d", semesterId: "s0", semesterCode: "2025-2", semesterLabel: "Genap 2025/2026", sks: 3, points: 2, letter: "C" }),
    ]);
    expect(khs.semesters.map((s) => s.semesterCode)).toEqual(["2025-2", "2026-1"]);
    expect(khs.semesters[1]).toMatchObject({ ips: 3.6, sks: 5 });
    expect(khs.semesters[0].ips).toBe(2);
    expect(khs.ipk).toBe(3);
    expect(khs.totalSks).toBe(8);
  });

  it("returns null GPA when nothing is graded", () => {
    expect(buildKhs([])).toEqual({ semesters: [], ipk: null, totalSks: 0 });
  });

  it("reads only the actor's grades and keeps the cumulative GPA for a single semester", async () => {
    const listPublishedGrades = vi.fn()
      .mockResolvedValueOnce([row({ points: 4 })])
      .mockResolvedValueOnce([row({ points: 4 }), row({ semesterId: "s0", semesterCode: "2025-2", points: 2, letter: "C" })]);
    const khs = await getKhs(student, { semesterId: "s1" }, repo({ listPublishedGrades }));
    expect(listPublishedGrades).toHaveBeenNthCalledWith(1, "s1", "s1");
    expect(listPublishedGrades).toHaveBeenNthCalledWith(2, "s1", null);
    expect(khs.semesters).toHaveLength(1);
    expect(khs.ipk).toBe(3);
  });

  it("denies staff roles", async () => {
    for (const role of ["lecturer", "admin"] as const) await expect(getKhs({ id: "x", role }, {}, repo())).rejects.toMatchObject({ status: 403 });
  });
});

describe("student card", () => {
  it("builds the card from the profile and active semester", async () => {
    await expect(getStudentCard(student, repo())).resolves.toEqual({ name: "Budi", npm: "2211010123", studyProgram: "Informatika", cohort: 2022, status: "active", semesterLabel: "Ganjil 2026/2027", validUntil: "2027-02-28" });
  });

  it("asks to complete the profile and marks non-enrolled students inactive", async () => {
    await expect(getStudentCard(student, repo({ findCard: vi.fn().mockResolvedValue({ name: "B", profile: null, activeSemester: null, enrolledNow: false }) }))).rejects.toMatchObject({ status: 404 });
    expect((await getStudentCard(student, repo({ findCard: vi.fn().mockResolvedValue({ name: "B", profile: { npm: "123456", studyProgram: "IF", cohort: 2022 }, activeSemester: null, enrolledNow: false }) }))).status).toBe("inactive");
  });
});

describe("finance", () => {
  it("lists only the actor's records with the outstanding total", async () => {
    const repository = repo();
    const { data } = await getFinance(student, { page: 1, limit: 20 }, repository);
    expect(repository.listFinance).toHaveBeenCalledWith("s1", { page: 1, limit: 20 });
    expect(repository.sumOutstanding).toHaveBeenCalledWith("s1");
    expect(data.outstandingIdr).toBe(1500000);
  });
});
