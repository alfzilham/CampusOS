import "server-only";
import { randomUUID } from "node:crypto";
import { getPrisma } from "../db/prisma";
import type { RoleRequestStatus } from "../../generated/prisma/client";
import type { AdminRoleRequestDto, RequestableRole, RoleRequestDto } from "./role-request-schema";
import type { RoleRequestRepository } from "../services/role-request-service";

type Row = { id: string; requestedRole: string; reason: string; status: RoleRequestStatus; createdAt: Date; decidedAt: Date | null; decisionNote: string | null };

function toDto(row: Row): RoleRequestDto {
  return {
    id: row.id, requestedRole: row.requestedRole as RequestableRole, reason: row.reason, status: row.status.toLowerCase() as RoleRequestDto["status"],
    createdAt: row.createdAt.toISOString(), decidedAt: row.decidedAt?.toISOString() ?? null, decisionNote: row.decisionNote,
  };
}

const select = { id: true, requestedRole: true, reason: true, status: true, createdAt: true, decidedAt: true, decisionNote: true } as const;

export const roleRequestRepository: RoleRequestRepository = {
  async create(userId, role, reason) {
    try {
      const row = await getPrisma().roleRequest.create({ data: { id: randomUUID(), userId, requestedRole: role, reason }, select });
      return { ok: true, request: toDto(row) };
    } catch (error) {
      if (typeof error === "object" && error !== null && "code" in error && error.code === "P2002") return { ok: false, reason: "pending-exists" };
      throw error;
    }
  },
  async listOwn(userId) {
    const rows = await getPrisma().roleRequest.findMany({ where: { userId }, orderBy: { createdAt: "desc" }, take: 50, select });
    return rows.map(toDto);
  },
  async listForAdmin(query) {
    const where = query.status ? { status: query.status.toUpperCase() as RoleRequestStatus } : {};
    const [rows, total] = await Promise.all([
      getPrisma().roleRequest.findMany({
        where, orderBy: { createdAt: "asc" }, skip: (query.page - 1) * query.limit, take: query.limit,
        select: { ...select, user: { select: { id: true, name: true, email: true } } },
      }),
      getPrisma().roleRequest.count({ where }),
    ]);
    const items: AdminRoleRequestDto[] = rows.map(({ user, ...row }) => ({ ...toDto(row), requester: user }));
    return { items, total };
  },
  async findForDecision(id) {
    const row = await getPrisma().roleRequest.findUnique({ where: { id }, select: { userId: true, requestedRole: true, status: true } });
    return row ? { userId: row.userId, requestedRole: row.requestedRole as RequestableRole, status: row.status } : null;
  },
  async decide(id, { approve, decidedById, note }) {
    return getPrisma().$transaction(async (tx) => {
      const updated = await tx.roleRequest.updateMany({
        where: { id, status: "PENDING" },
        data: { status: approve ? "APPROVED" : "REJECTED", decidedById, decidedAt: new Date(), decisionNote: note },
      });
      if (updated.count === 0) return null;
      const row = await tx.roleRequest.findUniqueOrThrow({ where: { id }, select: { ...select, userId: true, user: { select: { id: true, name: true, email: true } } } });
      if (approve) await tx.user.update({ where: { id: row.userId }, data: { role: row.requestedRole } });
      return { request: toDto(row), requester: row.user };
    });
  },
};
