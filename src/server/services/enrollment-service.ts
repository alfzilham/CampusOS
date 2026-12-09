import type { EnrollBody, EnrollmentDto, EnrollmentListQuery, KrsDto, OfferingDto, OfferingListQuery, SemesterDto } from "../models/academic-core-schema";
import { requirePermission, type AppRole } from "../rbac";
import { AppError } from "./app-error";

/** Maximum SKS a student may hold in one semester. */
export const MAX_SKS_PER_SEMESTER = 24;

export interface AcademicActor { id: string; role: AppRole }

export interface EnrollTarget {
  id: string; semesterId: string; code: string; sks: number; capacity: number | null; archived: boolean;
  krsOpensAt: Date; krsClosesAt: Date;
}

export type CreateEnrollmentResult = { ok: true; enrollment: EnrollmentDto } | { ok: false; reason: "full" | "duplicate" };

export interface EnrollmentRepository {
  listSemesters(): Promise<SemesterDto[]>;
  listOfferings(query: OfferingListQuery, viewerId: string): Promise<{ items: OfferingDto[]; total: number }>;
  findOffering(id: string): Promise<OfferingDto | null>;
  findActiveSemesterId(): Promise<string | null>;
  listOwnEnrollments(studentId: string, semesterId: string | null): Promise<EnrollmentDto[]>;
  findEnrollTarget(by: { offeringId: string } | { joinCode: string }): Promise<EnrollTarget | null>;
  findOwnEnrollment(studentId: string, enrollmentId: string): Promise<{ id: string; status: "enrolled" | "dropped"; krsClosesAt: Date; krsOpensAt: Date } | null>;
  /** Counts enrolled SKS in the semester and whether the same course code is already enrolled. */
  studentLoad(studentId: string, semesterId: string, code: string, offeringId: string): Promise<{ sks: number; sameCourse: boolean; alreadyEnrolledHere: boolean }>;
  /** Re-checks capacity and uniqueness inside one transaction before inserting. */
  createEnrollment(studentId: string, target: EnrollTarget): Promise<CreateEnrollmentResult>;
  markDropped(studentId: string, enrollmentId: string, at: Date): Promise<boolean>;
}

export interface EnrollmentDependencies { repository: EnrollmentRepository; now?: () => Date }

const clock = (deps: EnrollmentDependencies) => deps.now?.() ?? new Date();

export const listSemesters = (_actor: AcademicActor, deps: EnrollmentDependencies) => deps.repository.listSemesters();

export const listOfferings = (actor: AcademicActor, query: OfferingListQuery, deps: EnrollmentDependencies) =>
  deps.repository.listOfferings(query, actor.id);

export async function getOffering(_actor: AcademicActor, id: string, deps: EnrollmentDependencies): Promise<OfferingDto> {
  const offering = await deps.repository.findOffering(id);
  if (!offering) throw new AppError("NOT_FOUND", 404, "Class not found.");
  return offering;
}

export async function getKrs(actor: AcademicActor, query: EnrollmentListQuery, deps: EnrollmentDependencies): Promise<KrsDto> {
  requirePermission(actor, "enrollment:self");
  const semesterId = query.semesterId ?? (await deps.repository.findActiveSemesterId());
  const enrollments = (await deps.repository.listOwnEnrollments(actor.id, semesterId)).filter((e) => e.status === "enrolled");
  return { semesterId, totalSks: enrollments.reduce((sum, e) => sum + e.offering.sks, 0), maxSks: MAX_SKS_PER_SEMESTER, enrollments };
}

export async function enroll(actor: AcademicActor, body: EnrollBody, deps: EnrollmentDependencies): Promise<EnrollmentDto> {
  requirePermission(actor, "enrollment:self");
  const target = await deps.repository.findEnrollTarget(body);
  // An unknown join code and an unknown id look the same.
  if (!target) throw new AppError("NOT_FOUND", 404, "Class not found.");
  if (target.archived) throw new AppError("CONFLICT", 409, "Kelas ini sudah diarsipkan.");
  const now = clock(deps);
  if (now < target.krsOpensAt) throw new AppError("CONFLICT", 409, "Pengisian KRS belum dibuka.");
  if (now > target.krsClosesAt) throw new AppError("CONFLICT", 409, "Pengisian KRS sudah ditutup.");

  const load = await deps.repository.studentLoad(actor.id, target.semesterId, target.code, target.id);
  if (load.alreadyEnrolledHere) throw new AppError("CONFLICT", 409, "Anda sudah terdaftar di kelas ini.");
  if (load.sameCourse) throw new AppError("CONFLICT", 409, "Anda sudah mengambil mata kuliah ini di kelas lain pada semester yang sama.");
  if (load.sks + target.sks > MAX_SKS_PER_SEMESTER) throw new AppError("CONFLICT", 409, `Batas ${MAX_SKS_PER_SEMESTER} SKS per semester terlampaui.`);

  const result = await deps.repository.createEnrollment(actor.id, target);
  if (!result.ok) throw new AppError("CONFLICT", 409, result.reason === "full" ? "Kelas sudah penuh." : "Anda sudah terdaftar di kelas ini.");
  return result.enrollment;
}

export async function dropEnrollment(actor: AcademicActor, enrollmentId: string, deps: EnrollmentDependencies): Promise<{ id: string; status: "dropped" }> {
  requirePermission(actor, "enrollment:self");
  const own = await deps.repository.findOwnEnrollment(actor.id, enrollmentId);
  // Another student's enrollment is indistinguishable from a missing one.
  if (!own || own.status !== "enrolled") throw new AppError("NOT_FOUND", 404, "Enrollment not found.");
  const now = clock(deps);
  if (now > own.krsClosesAt) throw new AppError("CONFLICT", 409, "Pengisian KRS sudah ditutup; hubungi admin untuk membatalkan.");
  if (!(await deps.repository.markDropped(actor.id, enrollmentId, now))) throw new AppError("NOT_FOUND", 404, "Enrollment not found.");
  return { id: enrollmentId, status: "dropped" };
}
