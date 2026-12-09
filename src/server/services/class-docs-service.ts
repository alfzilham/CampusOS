import type { CalendarEventDto, CalendarInput, CalendarQuery, ContractDto, ContractInput, RpsDto, RpsInput } from "../models/class-docs-schema";
import { requirePermission, type AppRole } from "../rbac";
import { AppError } from "./app-error";
import type { AuditEventInput } from "./audit-service";

export interface DocsActor { id: string; role: AppRole }

export interface ClassDocsRepository {
  findAccess(offeringId: string, userId: string): Promise<{ lecturerId: string | null; enrolled: boolean } | null>;
  getRps(offeringId: string): Promise<RpsDto | null>;
  upsertRps(offeringId: string, input: RpsInput, updatedById: string): Promise<RpsDto>;
  getContract(offeringId: string): Promise<ContractDto | null>;
  upsertContract(offeringId: string, input: ContractInput, updatedById: string): Promise<ContractDto>;
  listCalendar(query: CalendarQuery): Promise<CalendarEventDto[]>;
  createCalendarEvent(input: CalendarInput, createdById: string): Promise<CalendarEventDto>;
  deleteCalendarEvent(id: string): Promise<boolean>;
}

export interface ClassDocsDependencies { repository: ClassDocsRepository; audit(event: AuditEventInput): Promise<void> }

const notFound = () => new AppError("NOT_FOUND", 404, "Class not found.");

/** Readers: the class lecturer, admins, and students enrolled in the class. Everyone else gets a 404. */
async function assertCanRead(actor: DocsActor, offeringId: string, deps: ClassDocsDependencies) {
  const access = await deps.repository.findAccess(offeringId, actor.id);
  if (!access) throw notFound();
  const allowed = actor.role === "admin" || (actor.role === "lecturer" && access.lecturerId === actor.id) || ((actor.role === "student" || actor.role === "assistant") && access.enrolled);
  if (!allowed) throw notFound();
}

async function assertCanEdit(actor: DocsActor, offeringId: string, deps: ClassDocsDependencies) {
  requirePermission(actor, "class:manage");
  const access = await deps.repository.findAccess(offeringId, actor.id);
  if (!access || (actor.role !== "admin" && access.lecturerId !== actor.id)) throw notFound();
}

export async function getRps(actor: DocsActor, offeringId: string, deps: ClassDocsDependencies) {
  await assertCanRead(actor, offeringId, deps);
  return deps.repository.getRps(offeringId);
}

export async function saveRps(actor: DocsActor, offeringId: string, input: RpsInput, deps: ClassDocsDependencies) {
  await assertCanEdit(actor, offeringId, deps);
  const saved = await deps.repository.upsertRps(offeringId, input, actor.id);
  await deps.audit({ actor, action: "rps.saved", targetType: "class_offering", targetId: offeringId });
  return saved;
}

export async function getContract(actor: DocsActor, offeringId: string, deps: ClassDocsDependencies) {
  await assertCanRead(actor, offeringId, deps);
  return deps.repository.getContract(offeringId);
}

export async function saveContract(actor: DocsActor, offeringId: string, input: ContractInput, deps: ClassDocsDependencies) {
  await assertCanEdit(actor, offeringId, deps);
  const saved = await deps.repository.upsertContract(offeringId, input, actor.id);
  await deps.audit({ actor, action: "contract.saved", targetType: "class_offering", targetId: offeringId });
  return saved;
}

/** The academic calendar is shared; any authenticated user may read it. */
export const listCalendar = (_actor: DocsActor, query: CalendarQuery, deps: ClassDocsDependencies) => deps.repository.listCalendar(query);

export async function createCalendarEvent(actor: DocsActor, input: CalendarInput, deps: ClassDocsDependencies) {
  requirePermission(actor, "calendar:manage");
  const event = await deps.repository.createCalendarEvent(input, actor.id);
  await deps.audit({ actor, action: "calendar.created", targetType: "calendar_event", targetId: event.id });
  return event;
}

export async function deleteCalendarEvent(actor: DocsActor, id: string, deps: ClassDocsDependencies) {
  requirePermission(actor, "calendar:manage");
  if (!(await deps.repository.deleteCalendarEvent(id))) throw new AppError("NOT_FOUND", 404, "Calendar event not found.");
  await deps.audit({ actor, action: "calendar.deleted", targetType: "calendar_event", targetId: id });
  return { id, deleted: true };
}
