import type { FinanceDto, FinanceQuery, FinanceRecordDto, GradeQuery, GradeRow, KhsDto, KhsSemesterDto, StudentCardDto } from "../models/records-schema";
import { requirePermission, type AppRole } from "../rbac";
import { AppError } from "./app-error";

export interface RecordsActor { id: string; role: AppRole }

/** Standard 4.0 scale. Letters that carry no points (for example `T`, postponed) are excluded from GPA. */
export const LETTER_POINTS: Readonly<Record<string, number>> = { A: 4, AB: 3.5, B: 3, BC: 2.5, C: 2, D: 1, E: 0 };

export interface RecordsRepository {
  /** Published grades of the student's own enrollments only. */
  listPublishedGrades(studentId: string, semesterId: string | null): Promise<GradeRow[]>;
  findCard(studentId: string): Promise<{ name: string; profile: { npm: string; studyProgram: string; cohort: number } | null; activeSemester: { label: string; endsOn: string } | null; enrolledNow: boolean } | null>;
  listFinance(studentId: string, query: FinanceQuery): Promise<{ items: FinanceRecordDto[]; total: number }>;
  sumOutstanding(studentId: string): Promise<number>;
}

const round2 = (n: number) => Math.round(n * 100) / 100;

function gpa(rows: { sks: number; points: number | null }[]): number | null {
  const counted = rows.filter((r) => r.points !== null);
  const sks = counted.reduce((sum, r) => sum + r.sks, 0);
  if (sks === 0) return null;
  return round2(counted.reduce((sum, r) => sum + r.sks * (r.points as number), 0) / sks);
}

export function buildKhs(rows: GradeRow[]): KhsDto {
  const bySemester = new Map<string, KhsSemesterDto>();
  for (const row of rows) {
    const entry = bySemester.get(row.semesterId) ?? { semesterId: row.semesterId, semesterCode: row.semesterCode, semesterLabel: row.semesterLabel, sks: 0, ips: null, items: [] };
    entry.items.push({ enrollmentId: row.enrollmentId, code: row.code, title: row.title, sks: row.sks, score: row.score, letter: row.letter, points: row.points });
    bySemester.set(row.semesterId, entry);
  }
  const semesters = [...bySemester.values()].sort((a, b) => a.semesterCode.localeCompare(b.semesterCode));
  for (const semester of semesters) {
    semester.ips = gpa(semester.items);
    semester.sks = semester.items.filter((i) => i.points !== null).reduce((sum, i) => sum + i.sks, 0);
  }
  return { semesters, ipk: gpa(rows), totalSks: rows.filter((r) => r.points !== null).reduce((sum, r) => sum + r.sks, 0) };
}

export async function getKhs(actor: RecordsActor, query: GradeQuery, repository: RecordsRepository): Promise<KhsDto> {
  requirePermission(actor, "enrollment:self");
  const rows = await repository.listPublishedGrades(actor.id, query.semesterId ?? null);
  const khs = buildKhs(rows);
  // A single-semester view still reports the cumulative GPA over every published grade.
  if (query.semesterId) khs.ipk = buildKhs(await repository.listPublishedGrades(actor.id, null)).ipk;
  return khs;
}

export async function getStudentCard(actor: RecordsActor, repository: RecordsRepository): Promise<StudentCardDto> {
  requirePermission(actor, "enrollment:self");
  const card = await repository.findCard(actor.id);
  if (!card?.profile) throw new AppError("NOT_FOUND", 404, "Lengkapi profil (NPM, program studi, angkatan) untuk melihat kartu mahasiswa.");
  return {
    name: card.name, ...card.profile, status: card.enrolledNow ? "active" : "inactive",
    semesterLabel: card.activeSemester?.label ?? null, validUntil: card.activeSemester?.endsOn ?? null,
  };
}

export async function getFinance(actor: RecordsActor, query: FinanceQuery, repository: RecordsRepository) {
  requirePermission(actor, "enrollment:self");
  const [page, outstandingIdr] = await Promise.all([repository.listFinance(actor.id, query), repository.sumOutstanding(actor.id)]);
  return { page, data: { outstandingIdr, records: page.items } satisfies FinanceDto };
}
