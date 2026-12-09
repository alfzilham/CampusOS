import { z } from "zod";
import { paginationShape, validatePaginationBounds } from "./pagination-schema";

const id = z.string().min(1).max(64);
export const adminIdSchema = id;

export const userListQuerySchema = z.object({
  ...paginationShape,
  q: z.string().trim().max(100).optional(),
  role: z.enum(["student", "assistant", "lecturer", "admin"]).optional(),
  status: z.enum(["active", "disabled"]).optional(),
}).superRefine(validatePaginationBounds);
export type UserListQuery = z.infer<typeof userListQuerySchema>;

/** Admin is deliberately not assignable here: it is granted only by a trusted operator. */
export const ASSIGNABLE_ROLES = ["student", "assistant", "lecturer"] as const;

export const userPatchSchema = z.object({
  role: z.enum(ASSIGNABLE_ROLES).optional(),
  disabled: z.boolean().optional(),
}).strict().refine((b) => b.role !== undefined || b.disabled !== undefined, "At least one field is required");
export type UserPatch = z.infer<typeof userPatchSchema>;

export const userInviteSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().toLowerCase().email().max(254),
  role: z.enum(ASSIGNABLE_ROLES),
}).strict();
export type UserInvite = z.infer<typeof userInviteSchema>;

export const auditQuerySchema = z.object({
  ...paginationShape,
  action: z.string().trim().min(1).max(80).optional(),
  actorId: id.optional(),
  from: z.iso.datetime({ offset: true }).optional(),
  to: z.iso.datetime({ offset: true }).optional(),
}).superRefine(validatePaginationBounds);
export type AuditQuery = z.infer<typeof auditQuerySchema>;

export const adminProjectQuerySchema = z.object({ status: z.enum(["proposed", "approved", "completed", "rejected"]).optional() });
export type AdminProjectQuery = z.infer<typeof adminProjectQuerySchema>;

export interface AdminUserDto {
  id: string; name: string; email: string; role: "student" | "assistant" | "lecturer" | "admin"; emailVerified: boolean;
  disabled: boolean; createdAt: string; npm: string | null; advisorId: string | null; advisorName: string | null;
}
export interface AuditEntryDto { id: string; action: string; actorId: string | null; actorName: string | null; actorRole: string | null; targetType: string | null; targetId: string | null; metadata: Record<string, unknown>; createdAt: string }
export interface AdminProjectDto { id: string; title: string; status: string; student: { id: string; name: string }; supervisor: { id: string; name: string } | null }
