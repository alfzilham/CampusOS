import type { AppRole } from "../rbac";
import { AppError } from "./app-error";
import type { AuditEventInput } from "./audit-service";

/** Deleted accounts are purged 30 days after the request (docs/PRODUCTION_PLAN.md). */
export const DELETION_GRACE_DAYS = 30;

export interface AccountActor { id: string; role: AppRole }

export interface AccountExportData {
  account: Record<string, unknown>;
  profile: Record<string, unknown> | null;
  notificationPreferences: unknown;
  tasks: unknown[];
  notifications: unknown[];
  schedule: { terms: unknown[]; courses: unknown[]; events: unknown[] };
}

export interface AccountRepository {
  gatherExport(ownerId: string): Promise<AccountExportData | null>;
  getDeletionRequestedAt(ownerId: string): Promise<Date | null>;
  setDeletionRequestedAt(ownerId: string, value: Date | null): Promise<void>;
  revokeAllSessions(ownerId: string): Promise<void>;
  findExpiredDeletionIds(cutoff: Date): Promise<string[]>;
  deleteUsers(ids: string[]): Promise<number>;
}

export interface AccountDependencies {
  repository: AccountRepository;
  audit(event: AuditEventInput): Promise<void>;
  now?: () => Date;
}

export interface DeletionStatus {
  pending: boolean;
  requestedAt: string | null;
  purgeAfter: string | null;
}

export function purgeDate(requestedAt: Date): Date {
  return new Date(requestedAt.getTime() + DELETION_GRACE_DAYS * 24 * 60 * 60 * 1000);
}

function statusFor(requestedAt: Date | null): DeletionStatus {
  return requestedAt
    ? { pending: true, requestedAt: requestedAt.toISOString(), purgeAfter: purgeDate(requestedAt).toISOString() }
    : { pending: false, requestedAt: null, purgeAfter: null };
}

export async function exportAccountData(actor: AccountActor, deps: AccountDependencies) {
  const data = await deps.repository.gatherExport(actor.id);
  if (!data) throw new AppError("NOT_FOUND", 404, "Account not found.");
  await deps.audit({ actor, action: "account.export", targetType: "user", targetId: actor.id });
  return { generatedAt: (deps.now?.() ?? new Date()).toISOString(), ...data };
}

export async function getDeletionStatus(actor: AccountActor, deps: AccountDependencies): Promise<DeletionStatus> {
  return statusFor(await deps.repository.getDeletionRequestedAt(actor.id));
}

/** Requires the current password, ends every session, and schedules the purge. Signing in again does not cancel it; use cancel. */
export async function requestAccountDeletion(actor: AccountActor, input: { passwordVerified: boolean }, deps: AccountDependencies): Promise<DeletionStatus> {
  if (!input.passwordVerified) throw new AppError("FORBIDDEN", 403, "Kata sandi tidak sesuai.");
  const existing = await deps.repository.getDeletionRequestedAt(actor.id);
  const requestedAt = existing ?? deps.now?.() ?? new Date();
  if (!existing) await deps.repository.setDeletionRequestedAt(actor.id, requestedAt);
  await deps.repository.revokeAllSessions(actor.id);
  await deps.audit({ actor, action: "account.deletion_requested", targetType: "user", targetId: actor.id });
  return statusFor(requestedAt);
}

export async function cancelAccountDeletion(actor: AccountActor, deps: AccountDependencies): Promise<DeletionStatus> {
  const existing = await deps.repository.getDeletionRequestedAt(actor.id);
  if (existing) {
    await deps.repository.setDeletionRequestedAt(actor.id, null);
    await deps.audit({ actor, action: "account.deletion_cancelled", targetType: "user", targetId: actor.id });
  }
  return statusFor(null);
}

/** Operator/cron entry point. Audit rows keep only the pseudonymous user id. */
export async function purgeDeletedAccounts(now: Date, deps: AccountDependencies): Promise<number> {
  const cutoff = new Date(now.getTime() - DELETION_GRACE_DAYS * 24 * 60 * 60 * 1000);
  const ids = await deps.repository.findExpiredDeletionIds(cutoff);
  if (ids.length === 0) return 0;
  const count = await deps.repository.deleteUsers(ids);
  for (const id of ids) await deps.audit({ actor: null, action: "account.purged", targetType: "user", targetId: id });
  return count;
}
