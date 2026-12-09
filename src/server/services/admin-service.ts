import type { AdminProjectDto, AdminProjectQuery, AdminUserDto, AuditEntryDto, AuditQuery, UserInvite, UserListQuery, UserPatch } from "../models/admin-schema";
import { requirePermission, type AppRole } from "../rbac";
import { AppError } from "./app-error";
import type { AuditEventInput } from "./audit-service";

export interface AdminActor { id: string; role: AppRole }

export interface AdminRepository {
  listUsers(query: UserListQuery): Promise<{ items: AdminUserDto[]; total: number }>;
  findUser(id: string): Promise<{ id: string; role: string; disabled: boolean; email: string } | null>;
  updateUser(id: string, patch: { role?: string; disabled?: boolean }): Promise<void>;
  revokeSessions(userId: string): Promise<void>;
  emailTaken(email: string): Promise<boolean>;
  createUser(input: UserInvite): Promise<{ id: string } | null>;
  listAudit(query: AuditQuery): Promise<{ items: AuditEntryDto[]; total: number }>;
  listProjects(query: AdminProjectQuery): Promise<AdminProjectDto[]>;
}

export interface AdminDependencies {
  repository: AdminRepository;
  audit(event: AuditEventInput): Promise<void>;
  /** Sends the invitee a link to set their own password. Never throws into the caller. */
  sendInvite(user: { email: string; name: string }): Promise<void>;
}

export async function listUsers(actor: AdminActor, query: UserListQuery, deps: AdminDependencies) {
  requirePermission(actor, "user:manage");
  return deps.repository.listUsers(query);
}

/**
 * Role and enabled-state changes. Admins cannot change themselves or other admins (no lockout, no peer takeover),
 * and `admin` is never assignable here.
 */
export async function updateUser(actor: AdminActor, userId: string, patch: UserPatch, deps: AdminDependencies) {
  requirePermission(actor, "user:manage");
  const target = await deps.repository.findUser(userId);
  if (!target) throw new AppError("NOT_FOUND", 404, "User not found.");
  if (target.id === actor.id) throw new AppError("FORBIDDEN", 403, "Anda tidak dapat mengubah akun Anda sendiri.");
  if (target.role === "admin") throw new AppError("FORBIDDEN", 403, "Akun admin hanya dapat diubah oleh operator.");

  const changes: { role?: string; disabled?: boolean } = {};
  if (patch.role !== undefined && patch.role !== target.role) changes.role = patch.role;
  if (patch.disabled !== undefined && patch.disabled !== target.disabled) changes.disabled = patch.disabled;
  if (Object.keys(changes).length === 0) return { id: userId, role: target.role, disabled: target.disabled };

  await deps.repository.updateUser(userId, changes);
  if (changes.disabled) await deps.repository.revokeSessions(userId);
  if (changes.role) await deps.audit({ actor, action: "user.role_changed", targetType: "user", targetId: userId, metadata: { from: target.role, to: changes.role } });
  if (changes.disabled !== undefined) await deps.audit({ actor, action: changes.disabled ? "user.disabled" : "user.enabled", targetType: "user", targetId: userId });
  return { id: userId, role: changes.role ?? target.role, disabled: changes.disabled ?? target.disabled };
}

/** Creates a verified account for someone without a campus email; they set their own password through the reset flow. */
export async function inviteUser(actor: AdminActor, input: UserInvite, deps: AdminDependencies) {
  requirePermission(actor, "user:manage");
  if (await deps.repository.emailTaken(input.email)) throw new AppError("CONFLICT", 409, "Email sudah terdaftar.");
  const created = await deps.repository.createUser(input);
  if (!created) throw new AppError("CONFLICT", 409, "Email sudah terdaftar.");
  await deps.audit({ actor, action: "user.invited", targetType: "user", targetId: created.id, metadata: { role: input.role } });
  await deps.sendInvite({ email: input.email, name: input.name }).catch(() => undefined);
  return { id: created.id };
}

export async function listAuditLog(actor: AdminActor, query: AuditQuery, deps: AdminDependencies) {
  requirePermission(actor, "audit:read");
  return deps.repository.listAudit(query);
}

export async function listFinalProjects(actor: AdminActor, query: AdminProjectQuery, deps: AdminDependencies) {
  requirePermission(actor, "user:manage");
  return deps.repository.listProjects(query);
}
