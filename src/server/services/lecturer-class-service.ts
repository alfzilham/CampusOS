import { randomInt } from "node:crypto";
import type { AnnouncementCreate, AnnouncementDto, LecturerOfferingDto, OfferingPatch, RosterEntryDto } from "../models/lecturer-class-schema";
import { requirePermission, type AppRole } from "../rbac";
import { AppError } from "./app-error";
import type { AuditEventInput } from "./audit-service";

export interface ClassActor { id: string; role: AppRole }

export interface LecturerClassRepository {
  listOfferings(scope: { lecturerId: string | null }): Promise<LecturerOfferingDto[]>;
  getOffering(id: string): Promise<(LecturerOfferingDto & { lecturerId: string | null }) | null>;
  updateOffering(id: string, patch: OfferingPatch): Promise<void>;
  setJoinCode(id: string, code: string): Promise<boolean>;
  listRoster(offeringId: string): Promise<RosterEntryDto[]>;
  findStudentByNpm(npm: string): Promise<string | null>;
  addToRoster(offeringId: string, studentId: string): Promise<{ ok: true; entry: RosterEntryDto } | { ok: false; reason: "full" | "duplicate" }>;
  removeFromRoster(offeringId: string, enrollmentId: string): Promise<boolean>;
  createAnnouncement(offeringId: string, authorId: string, input: AnnouncementCreate): Promise<AnnouncementDto>;
  listAnnouncements(offeringId: string): Promise<AnnouncementDto[]>;
  findAnnouncement(id: string): Promise<{ id: string; offeringId: string; authorId: string } | null>;
  deleteAnnouncement(id: string): Promise<void>;
  notifyEnrolled(offeringId: string, title: string, body: string): Promise<number>;
  /** Reader access for announcements: lecturer id and whether the user is enrolled. */
  findAccess(offeringId: string, userId: string): Promise<{ lecturerId: string | null; enrolled: boolean } | null>;
}

export interface LecturerClassDependencies { repository: LecturerClassRepository; audit(event: AuditEventInput): Promise<void> }

const notFound = () => new AppError("NOT_FOUND", 404, "Class not found.");

/** Lecturers manage their own classes; admins manage any. Other classes look like they do not exist. */
async function authorize(actor: ClassActor, offeringId: string, deps: LecturerClassDependencies) {
  requirePermission(actor, "class:manage");
  const offering = await deps.repository.getOffering(offeringId);
  if (!offering || (actor.role !== "admin" && offering.lecturerId !== actor.id)) throw notFound();
  return offering;
}

export async function listManagedOfferings(actor: ClassActor, deps: LecturerClassDependencies) {
  requirePermission(actor, "class:manage");
  return deps.repository.listOfferings({ lecturerId: actor.role === "admin" ? null : actor.id });
}

export async function getManagedOffering(actor: ClassActor, id: string, deps: LecturerClassDependencies): Promise<LecturerOfferingDto> {
  const { lecturerId: _lecturerId, ...dto } = await authorize(actor, id, deps);
  void _lecturerId;
  return dto;
}

export async function updateManagedOffering(actor: ClassActor, id: string, patch: OfferingPatch, deps: LecturerClassDependencies) {
  const offering = await authorize(actor, id, deps);
  if (patch.capacity !== undefined && patch.capacity !== null && patch.capacity < offering.enrolledCount) {
    throw new AppError("CONFLICT", 409, "Kapasitas tidak boleh lebih kecil dari jumlah peserta saat ini.");
  }
  await deps.repository.updateOffering(id, patch);
  await deps.audit({ actor, action: "class.updated", targetType: "class_offering", targetId: id, metadata: { fields: Object.keys(patch) } });
  return getManagedOffering(actor, id, deps);
}

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export function newJoinCode(): string {
  return Array.from({ length: 8 }, () => CODE_ALPHABET[randomInt(CODE_ALPHABET.length)]).join("");
}

export async function rotateJoinCode(actor: ClassActor, id: string, deps: LecturerClassDependencies) {
  await authorize(actor, id, deps);
  for (let attempt = 0; attempt < 5; attempt++) {
    const code = newJoinCode();
    if (await deps.repository.setJoinCode(id, code)) {
      await deps.audit({ actor, action: "class.join_code_rotated", targetType: "class_offering", targetId: id });
      return { joinCode: code };
    }
  }
  throw new AppError("SERVICE_UNAVAILABLE", 503, "Kode gabung belum dapat dibuat. Coba lagi.");
}

export async function getRoster(actor: ClassActor, id: string, deps: LecturerClassDependencies) {
  await authorize(actor, id, deps);
  return deps.repository.listRoster(id);
}

export async function addStudent(actor: ClassActor, id: string, npm: string, deps: LecturerClassDependencies) {
  await authorize(actor, id, deps);
  const studentId = await deps.repository.findStudentByNpm(npm);
  if (!studentId) throw new AppError("NOT_FOUND", 404, "Mahasiswa dengan NPM tersebut tidak ditemukan.");
  const result = await deps.repository.addToRoster(id, studentId);
  if (!result.ok) throw new AppError("CONFLICT", 409, result.reason === "full" ? "Kelas sudah penuh." : "Mahasiswa sudah terdaftar di kelas ini.");
  await deps.audit({ actor, action: "roster.added", targetType: "class_offering", targetId: id, metadata: { studentId } });
  return result.entry;
}

export async function removeStudent(actor: ClassActor, id: string, enrollmentId: string, deps: LecturerClassDependencies) {
  await authorize(actor, id, deps);
  if (!(await deps.repository.removeFromRoster(id, enrollmentId))) throw new AppError("NOT_FOUND", 404, "Enrollment not found.");
  await deps.audit({ actor, action: "roster.removed", targetType: "class_offering", targetId: id, metadata: { enrollmentId } });
  return { id: enrollmentId, status: "dropped" as const };
}

export async function postAnnouncement(actor: ClassActor, id: string, input: AnnouncementCreate, deps: LecturerClassDependencies) {
  const offering = await authorize(actor, id, deps);
  const created = await deps.repository.createAnnouncement(id, actor.id, input);
  // Students are notified in-app; a delivery problem must not lose the announcement.
  await deps.repository.notifyEnrolled(id, `Pengumuman ${offering.code}: ${input.title}`, input.body.slice(0, 300)).catch(() => 0);
  await deps.audit({ actor, action: "announcement.posted", targetType: "class_offering", targetId: id });
  return created;
}

/** Readable by the class lecturer, admins and enrolled students; everyone else gets a 404. */
export async function listAnnouncements(actor: ClassActor, id: string, deps: LecturerClassDependencies) {
  const access = await deps.repository.findAccess(id, actor.id);
  const allowed = access && (actor.role === "admin" || (actor.role === "lecturer" && access.lecturerId === actor.id) || ((actor.role === "student" || actor.role === "assistant") && access.enrolled));
  if (!allowed) throw notFound();
  return deps.repository.listAnnouncements(id);
}

export async function deleteAnnouncement(actor: ClassActor, announcementId: string, deps: LecturerClassDependencies) {
  requirePermission(actor, "class:manage");
  const found = await deps.repository.findAnnouncement(announcementId);
  if (!found) throw new AppError("NOT_FOUND", 404, "Announcement not found.");
  await authorize(actor, found.offeringId, deps);
  await deps.repository.deleteAnnouncement(announcementId);
  await deps.audit({ actor, action: "announcement.deleted", targetType: "class_offering", targetId: found.offeringId });
  return { id: announcementId, deleted: true };
}
