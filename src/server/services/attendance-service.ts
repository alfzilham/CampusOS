import type { AttendanceQuery, AttendanceStatusDto, AttendanceSummaryDto, CheckInResultDto, CreateSessionBody, SessionDetailDto, SessionDto, SessionEntryDto, SessionSummaryDto } from "../models/attendance-schema";
import { requirePermission, type AppRole } from "../rbac";
import { AppError } from "./app-error";
import { createQrToken, newSessionSecret, parseQrToken, verifyQrToken } from "./attendance-token";
import type { AuditEventInput } from "./audit-service";

export interface AttendanceActor { id: string; role: AppRole }

export interface SessionRecord extends SessionDto { lecturerId: string | null; qrSecret: string }

export interface AttendanceRepository {
  findOfferingOwner(offeringId: string): Promise<{ id: string; lecturerId: string | null } | null>;
  createSession(input: { id: string; offeringId: string; meetingNumber: number; opensAt: Date; closesAt: Date; qrSecret: string; createdById: string }): Promise<SessionDto | null>;
  findSession(sessionId: string): Promise<SessionRecord | null>;
  closeSession(sessionId: string, at: Date): Promise<void>;
  isEnrolled(studentId: string, offeringId: string): Promise<boolean>;
  recordPresent(sessionId: string, studentId: string, at: Date): Promise<{ created: boolean; markedAt: Date }>;
  summarize(studentId: string, offeringId: string | null, now: Date): Promise<AttendanceSummaryDto[]>;
  isAssignedAssistant(offeringId: string, userId: string): Promise<boolean>;
  listSessions(offeringId: string): Promise<SessionSummaryDto[]>;
  sessionRoster(sessionId: string, offeringId: string): Promise<SessionEntryDto[]>;
  upsertMark(sessionId: string, studentId: string, status: AttendanceStatusDto, markedById: string, at: Date): Promise<void>;
}

export interface AttendanceDependencies {
  repository: AttendanceRepository;
  audit(event: AuditEventInput): Promise<void>;
  now?: () => Date;
  newId?: () => string;
}

const clock = (d: AttendanceDependencies) => d.now?.() ?? new Date();

/**
 * Who may run attendance for a class: its lecturer, an assistant assigned to it, or an admin.
 * Anyone else gets a 404 so the class (or session) is indistinguishable from a missing one.
 */
async function mayRun(actor: AttendanceActor, offeringId: string, lecturerId: string | null, deps: AttendanceDependencies) {
  if (actor.role === "admin") return true;
  if (actor.role === "lecturer") return lecturerId === actor.id;
  return deps.repository.isAssignedAssistant(offeringId, actor.id);
}

async function authorizeStaff(actor: AttendanceActor, offeringId: string, deps: AttendanceDependencies) {
  requirePermission(actor, "attendance:run");
  const offering = await deps.repository.findOfferingOwner(offeringId);
  if (!offering || !(await mayRun(actor, offeringId, offering.lecturerId, deps))) throw new AppError("NOT_FOUND", 404, "Class not found.");
}

async function authorizeSession(actor: AttendanceActor, sessionId: string, deps: AttendanceDependencies) {
  requirePermission(actor, "attendance:run");
  const session = await deps.repository.findSession(sessionId);
  if (!session || !(await mayRun(actor, session.offeringId, session.lecturerId, deps))) throw new AppError("NOT_FOUND", 404, "Attendance session not found.");
  return session;
}

export async function listAttendanceSessions(actor: AttendanceActor, offeringId: string, deps: AttendanceDependencies): Promise<SessionSummaryDto[]> {
  await authorizeStaff(actor, offeringId, deps);
  return deps.repository.listSessions(offeringId);
}

export async function getAttendanceSession(actor: AttendanceActor, sessionId: string, deps: AttendanceDependencies): Promise<SessionDetailDto> {
  const session = await authorizeSession(actor, sessionId, deps);
  const { qrSecret: _secret, lecturerId: _lecturer, ...dto } = session;
  void _secret; void _lecturer;
  return { session: dto, entries: await deps.repository.sessionRoster(session.id, session.offeringId) };
}

/** Manual correction (excused, sick, absent or present) for an enrolled student; recorded with the staff member who made it. */
export async function markAttendance(actor: AttendanceActor, sessionId: string, studentId: string, status: AttendanceStatusDto, deps: AttendanceDependencies) {
  const session = await authorizeSession(actor, sessionId, deps);
  if (!(await deps.repository.isEnrolled(studentId, session.offeringId))) throw new AppError("NOT_FOUND", 404, "Student is not enrolled in this class.");
  await deps.repository.upsertMark(session.id, studentId, status, actor.id, clock(deps));
  await deps.audit({ actor, action: "attendance.marked", targetType: "attendance_session", targetId: session.id, metadata: { studentId, status } });
  return { sessionId: session.id, studentId, status };
}

export async function createAttendanceSession(actor: AttendanceActor, offeringId: string, body: CreateSessionBody, deps: AttendanceDependencies): Promise<SessionDto> {
  await authorizeStaff(actor, offeringId, deps);
  const opensAt = body.opensAt ? new Date(body.opensAt) : clock(deps);
  const closesAt = new Date(opensAt.getTime() + body.durationMinutes * 60_000);
  const id = deps.newId?.() ?? crypto.randomUUID();
  const created = await deps.repository.createSession({ id, offeringId, meetingNumber: body.meetingNumber, opensAt, closesAt, qrSecret: newSessionSecret(), createdById: actor.id });
  if (!created) throw new AppError("CONFLICT", 409, "Pertemuan ini sudah memiliki sesi absensi.");
  await deps.audit({ actor, action: "attendance.session_opened", targetType: "attendance_session", targetId: id, metadata: { offeringId, meetingNumber: body.meetingNumber } });
  return created;
}

export async function getQrToken(actor: AttendanceActor, sessionId: string, deps: AttendanceDependencies) {
  const session = await authorizeSession(actor, sessionId, deps);
  const now = clock(deps);
  if (session.closedAt || now > new Date(session.closesAt)) throw new AppError("CONFLICT", 409, "Sesi absensi sudah ditutup.");
  const { token, expiresAt } = createQrToken(session.qrSecret, session.id, now);
  return { token, expiresAt: expiresAt.toISOString(), sessionId: session.id };
}

export async function closeAttendanceSession(actor: AttendanceActor, sessionId: string, deps: AttendanceDependencies) {
  const session = await authorizeSession(actor, sessionId, deps);
  if (!session.closedAt) {
    await deps.repository.closeSession(session.id, clock(deps));
    await deps.audit({ actor, action: "attendance.session_closed", targetType: "attendance_session", targetId: session.id });
  }
  return { id: session.id, closed: true };
}

export async function checkIn(actor: AttendanceActor, token: string, deps: AttendanceDependencies): Promise<CheckInResultDto> {
  requirePermission(actor, "enrollment:self");
  const invalid = () => new AppError("INVALID_REQUEST", 400, "Kode QR tidak valid atau sudah kedaluwarsa. Pindai kode terbaru.");
  const parsed = parseQrToken(token);
  if (!parsed) throw invalid();
  const session = await deps.repository.findSession(parsed.sessionId);
  const now = clock(deps);
  // Unknown session, bad signature and stale window are all reported identically.
  if (!session || !verifyQrToken(session.qrSecret, parsed, now)) throw invalid();
  if (session.closedAt || now < new Date(session.opensAt) || now > new Date(session.closesAt)) throw new AppError("CONFLICT", 409, "Sesi absensi tidak sedang dibuka.");
  if (!(await deps.repository.isEnrolled(actor.id, session.offeringId))) throw new AppError("FORBIDDEN", 403, "Anda tidak terdaftar di kelas ini.");
  const result = await deps.repository.recordPresent(session.id, actor.id, now);
  if (result.created) await deps.audit({ actor, action: "attendance.check_in", targetType: "attendance_session", targetId: session.id });
  return { sessionId: session.id, offeringId: session.offeringId, status: "present", alreadyChecked: !result.created, markedAt: result.markedAt.toISOString() };
}

export async function getOwnAttendance(actor: AttendanceActor, query: AttendanceQuery, deps: AttendanceDependencies) {
  requirePermission(actor, "enrollment:self");
  return deps.repository.summarize(actor.id, query.offeringId ?? null, clock(deps));
}

/** Attendance percentage is the share of held sessions the student was present for (excused days do not count as present). */
export function attendancePercentage(held: number, present: number): number | null {
  return held === 0 ? null : Math.round((present / held) * 1000) / 10;
}
