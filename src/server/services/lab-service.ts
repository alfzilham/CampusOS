import type { AssistantDto, AssistedOfferingDto, ScheduleSlotDto } from "../models/lab-schema";
import { requirePermission, type AppRole } from "../rbac";
import { AppError } from "./app-error";
import type { AuditEventInput } from "./audit-service";

export interface LabActor { id: string; role: AppRole }

export interface LabRepository {
  findOfferingOwner(offeringId: string): Promise<{ id: string; lecturerId: string | null } | null>;
  listAssistants(offeringId: string): Promise<AssistantDto[]>;
  /** Resolves an NPM to a user only when that user currently has the assistant role. */
  findAssistantByNpm(npm: string): Promise<string | null>;
  assign(offeringId: string, assistantId: string, createdById: string): Promise<AssistantDto | null>;
  unassign(offeringId: string, assistantId: string): Promise<boolean>;
  listAssisted(assistantId: string): Promise<AssistedOfferingDto[]>;
}

export interface LabDependencies { repository: LabRepository; audit(event: AuditEventInput): Promise<void> }

async function authorize(actor: LabActor, offeringId: string, deps: LabDependencies) {
  requirePermission(actor, "class:manage");
  const offering = await deps.repository.findOfferingOwner(offeringId);
  if (!offering || (actor.role !== "admin" && offering.lecturerId !== actor.id)) throw new AppError("NOT_FOUND", 404, "Class not found.");
}

export async function listAssistants(actor: LabActor, offeringId: string, deps: LabDependencies) {
  await authorize(actor, offeringId, deps);
  return deps.repository.listAssistants(offeringId);
}

export async function assignAssistant(actor: LabActor, offeringId: string, npm: string, deps: LabDependencies) {
  await authorize(actor, offeringId, deps);
  const assistantId = await deps.repository.findAssistantByNpm(npm);
  if (!assistantId) throw new AppError("NOT_FOUND", 404, "Asisten dengan NPM tersebut tidak ditemukan atau belum memiliki peran asisten.");
  const assigned = await deps.repository.assign(offeringId, assistantId, actor.id);
  if (!assigned) throw new AppError("CONFLICT", 409, "Asisten sudah ditugaskan di kelas ini.");
  await deps.audit({ actor, action: "assistant.assigned", targetType: "class_offering", targetId: offeringId, metadata: { assistantId } });
  return assigned;
}

export async function removeAssistant(actor: LabActor, offeringId: string, assistantId: string, deps: LabDependencies) {
  await authorize(actor, offeringId, deps);
  if (!(await deps.repository.unassign(offeringId, assistantId))) throw new AppError("NOT_FOUND", 404, "Assignment not found.");
  await deps.audit({ actor, action: "assistant.unassigned", targetType: "class_offering", targetId: offeringId, metadata: { assistantId } });
  return { assistantId, removed: true };
}

/** Assistants see only the classes they are assigned to. */
export async function listAssistedOfferings(actor: LabActor, deps: LabDependencies): Promise<AssistedOfferingDto[]> {
  requirePermission(actor, "attendance:run");
  if (actor.role !== "assistant") throw new AppError("FORBIDDEN", 403, "Only assistants have lab assignments.");
  return deps.repository.listAssisted(actor.id);
}

export async function assistantSchedule(actor: LabActor, deps: LabDependencies): Promise<ScheduleSlotDto[]> {
  const offerings = await listAssistedOfferings(actor, deps);
  return offerings
    .flatMap((o) => o.meetings.map((m) => ({ offeringId: o.id, code: o.code, title: o.title, section: o.section, ...m })))
    .sort((a, b) => a.weekday - b.weekday || a.startMinute - b.startMinute);
}
