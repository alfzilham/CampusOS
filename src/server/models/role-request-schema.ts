import { z } from "zod";
import { paginationShape, validatePaginationBounds } from "./pagination-schema";

export const REQUESTABLE_ROLES = ["assistant", "lecturer"] as const;
export type RequestableRole = (typeof REQUESTABLE_ROLES)[number];

export const roleRequestCreateSchema = z.object({
  role: z.enum(REQUESTABLE_ROLES),
  reason: z.string().trim().min(10).max(1000),
}).strict();

export const roleRequestDecisionSchema = z.object({
  decision: z.enum(["approve", "reject"]),
  note: z.string().trim().max(1000).optional(),
}).strict();

export const roleRequestIdSchema = z.string().min(1).max(64);

export const roleRequestListQuerySchema = z.object({
  ...paginationShape,
  status: z.enum(["pending", "approved", "rejected"]).optional(),
}).superRefine(validatePaginationBounds);

export type RoleRequestListQuery = z.infer<typeof roleRequestListQuerySchema>;

export interface RoleRequestDto {
  id: string;
  requestedRole: RequestableRole;
  reason: string;
  status: "pending" | "approved" | "rejected";
  createdAt: string;
  decidedAt: string | null;
  decisionNote: string | null;
}

export interface AdminRoleRequestDto extends RoleRequestDto {
  requester: { id: string; name: string; email: string };
}
