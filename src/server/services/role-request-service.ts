import type { AdminRoleRequestDto, RequestableRole, RoleRequestDto, RoleRequestListQuery } from "../models/role-request-schema";
import { requirePermission, type AppRole } from "../rbac";
import { AppError } from "./app-error";
import type { AuditEventInput } from "./audit-service";

export interface RoleRequestActor { id: string; role: AppRole }

export interface DecisionResult {
  request: RoleRequestDto;
  requester: { id: string; name: string; email: string };
}

export interface RoleRequestRepository {
  create(userId: string, role: RequestableRole, reason: string): Promise<{ ok: true; request: RoleRequestDto } | { ok: false; reason: "pending-exists" }>;
  listOwn(userId: string): Promise<RoleRequestDto[]>;
  listForAdmin(query: RoleRequestListQuery): Promise<{ items: AdminRoleRequestDto[]; total: number }>;
  findForDecision(id: string): Promise<{ userId: string; requestedRole: RequestableRole; status: string } | null>;
  /** Atomically moves a pending request to its final state and, on approval, sets the user's role. Null if no longer pending. */
  decide(id: string, input: { approve: boolean; decidedById: string; note: string | null }): Promise<DecisionResult | null>;
}

export interface RoleRequestDependencies {
  repository: RoleRequestRepository;
  audit(event: AuditEventInput): Promise<void>;
  notify(result: DecisionResult, approved: boolean): Promise<void>;
  isEnabled(): boolean;
}

function assertEnabled(deps: RoleRequestDependencies) {
  if (!deps.isEnabled()) throw new AppError("SERVICE_UNAVAILABLE", 503, "Permintaan peran belum tersedia.");
}

export async function createRoleRequest(actor: RoleRequestActor, input: { role: RequestableRole; reason: string }, deps: RoleRequestDependencies) {
  assertEnabled(deps);
  if (actor.role !== "student") throw new AppError("FORBIDDEN", 403, "Only student accounts can request another role.");
  const result = await deps.repository.create(actor.id, input.role, input.reason);
  if (!result.ok) throw new AppError("CONFLICT", 409, "Anda masih memiliki permintaan peran yang menunggu keputusan.");
  await deps.audit({ actor, action: "role_request.created", targetType: "role_request", targetId: result.request.id, metadata: { requestedRole: input.role } });
  return result.request;
}

export async function listOwnRoleRequests(actor: RoleRequestActor, deps: RoleRequestDependencies) {
  return deps.repository.listOwn(actor.id);
}

export async function listRoleRequestsForAdmin(actor: RoleRequestActor, query: RoleRequestListQuery, deps: RoleRequestDependencies) {
  requirePermission(actor, "role:approve");
  return deps.repository.listForAdmin(query);
}

export async function decideRoleRequest(actor: RoleRequestActor, id: string, input: { decision: "approve" | "reject"; note?: string }, deps: RoleRequestDependencies) {
  requirePermission(actor, "role:approve");
  const existing = await deps.repository.findForDecision(id);
  if (!existing) throw new AppError("NOT_FOUND", 404, "Role request not found.");
  if (existing.userId === actor.id) throw new AppError("FORBIDDEN", 403, "You cannot decide your own request.");
  const approve = input.decision === "approve";
  const result = await deps.repository.decide(id, { approve, decidedById: actor.id, note: input.note ?? null });
  if (!result) throw new AppError("CONFLICT", 409, "This request has already been decided.");
  await deps.audit({
    actor, action: approve ? "role_request.approved" : "role_request.rejected", targetType: "user", targetId: result.requester.id,
    metadata: { requestId: id, requestedRole: result.request.requestedRole },
  });
  // Delivery problems must not undo a recorded decision.
  await deps.notify(result, approve).catch(() => undefined);
  return result.request;
}
