import { randomUUID } from "node:crypto";
import type { AppRole } from "../rbac";

/** Audit retention agreed in docs/PRODUCTION_PLAN.md: 24 months. */
export const AUDIT_RETENTION_MONTHS = 24;

export interface AuditEventInput {
  actor: { id: string; role: AppRole } | null;
  action: string;
  targetType?: string;
  targetId?: string;
  metadata?: Record<string, unknown>;
  requestId?: string;
}

export interface AuditRecord {
  id: string;
  actorId: string | null;
  actorRole: string | null;
  action: string;
  targetType: string | null;
  targetId: string | null;
  metadata: Record<string, unknown>;
  requestId: string | null;
}

export interface AuditRepository {
  insert(record: AuditRecord): Promise<void>;
  deleteOlderThan(cutoff: Date): Promise<number>;
}

const SENSITIVE_KEY = /pass(word)?|secret|token|authorization|cookie|session|otp|code|nim|phone|address/i;
const EMAIL = /[^\s@]+@[^\s@]+\.[^\s@]+/g;
const MAX_DEPTH = 4;
const MAX_STRING = 500;

function scrubValue(value: unknown, depth: number): unknown {
  if (typeof value === "string") return value.replace(EMAIL, "[email]").slice(0, MAX_STRING);
  if (value === null || typeof value === "number" || typeof value === "boolean") return value;
  if (depth >= MAX_DEPTH) return "[truncated]";
  if (Array.isArray(value)) return value.slice(0, 50).map((item) => scrubValue(item, depth + 1));
  if (typeof value === "object") return scrubMetadata(value as Record<string, unknown>, depth + 1);
  return undefined;
}

/** Removes credentials and personal identifiers so audit metadata never stores PII. */
export function scrubMetadata(metadata: Record<string, unknown>, depth = 0): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(metadata)) {
    if (SENSITIVE_KEY.test(key)) {
      result[key] = "[redacted]";
      continue;
    }
    const scrubbed = scrubValue(value, depth);
    if (scrubbed !== undefined) result[key] = scrubbed;
  }
  return result;
}

export async function recordAuditEvent(input: AuditEventInput, repository: AuditRepository): Promise<void> {
  await repository.insert({
    id: randomUUID(),
    actorId: input.actor?.id ?? null,
    actorRole: input.actor?.role ?? null,
    action: input.action,
    targetType: input.targetType ?? null,
    targetId: input.targetId ?? null,
    metadata: scrubMetadata(input.metadata ?? {}),
    requestId: input.requestId ?? null,
  });
}

export function auditRetentionCutoff(now: Date, months = AUDIT_RETENTION_MONTHS): Date {
  const cutoff = new Date(now);
  cutoff.setUTCMonth(cutoff.getUTCMonth() - months);
  return cutoff;
}

export function purgeExpiredAuditEvents(now: Date, repository: AuditRepository): Promise<number> {
  return repository.deleteOlderThan(auditRetentionCutoff(now));
}
