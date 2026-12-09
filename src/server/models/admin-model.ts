import "server-only";
import { randomBytes, randomUUID } from "node:crypto";
import { getPrisma } from "../db/prisma";
import type { Prisma } from "../../generated/prisma/client";
import type { AdminUserDto } from "./admin-schema";
import type { AdminRepository } from "../services/admin-service";

const userSelect = {
  id: true, name: true, email: true, role: true, emailVerified: true, disabledAt: true, createdAt: true,
  studentProfile: { select: { npm: true, advisorId: true, advisor: { select: { name: true } } } },
} satisfies Prisma.UserSelect;

const toUser = (u: Prisma.UserGetPayload<{ select: typeof userSelect }>): AdminUserDto => ({
  id: u.id, name: u.name, email: u.email, role: u.role as AdminUserDto["role"], emailVerified: u.emailVerified, disabled: Boolean(u.disabledAt), createdAt: u.createdAt.toISOString(),
  npm: u.studentProfile?.npm ?? null, advisorId: u.studentProfile?.advisorId ?? null, advisorName: u.studentProfile?.advisor?.name ?? null,
});

export const adminRepository: AdminRepository = {
  async listUsers(query) {
    const where: Prisma.UserWhereInput = {
      ...(query.role ? { role: query.role } : {}),
      ...(query.status ? { disabledAt: query.status === "disabled" ? { not: null } : null } : {}),
      ...(query.q ? { OR: [{ name: { contains: query.q, mode: "insensitive" } }, { email: { contains: query.q, mode: "insensitive" } }, { studentProfile: { npm: { contains: query.q } } }] } : {}),
    };
    const [rows, total] = await Promise.all([
      getPrisma().user.findMany({ where, orderBy: [{ createdAt: "desc" }, { id: "asc" }], skip: (query.page - 1) * query.limit, take: query.limit, select: userSelect }),
      getPrisma().user.count({ where }),
    ]);
    return { items: rows.map(toUser), total };
  },
  async findUser(id) {
    const u = await getPrisma().user.findUnique({ where: { id }, select: { id: true, role: true, email: true, disabledAt: true } });
    return u ? { id: u.id, role: u.role, email: u.email, disabled: Boolean(u.disabledAt) } : null;
  },
  async updateUser(id, patch) {
    await getPrisma().user.update({ where: { id }, data: { ...(patch.role ? { role: patch.role } : {}), ...(patch.disabled !== undefined ? { disabledAt: patch.disabled ? new Date() : null } : {}) } });
  },
  async revokeSessions(userId) {
    await getPrisma().session.deleteMany({ where: { userId } });
  },
  async emailTaken(email) {
    return (await getPrisma().user.count({ where: { email } })) > 0;
  },
  async createUser(input) {
    const id = randomUUID();
    try {
      await getPrisma().$transaction(async (tx) => {
        await tx.user.create({ data: { id, name: input.name, email: input.email, emailVerified: true, role: input.role } });
        // No usable password is set; the person chooses one through the password reset link.
        await tx.account.create({ data: { id: randomUUID(), accountId: id, providerId: "credential", userId: id, password: `disabled:${randomBytes(16).toString("hex")}` } });
      });
      return { id };
    } catch (error) {
      if (typeof error === "object" && error !== null && "code" in error && error.code === "P2002") return null;
      throw error;
    }
  },
  async listAudit(query) {
    const where: Prisma.AuditLogWhereInput = {
      ...(query.action ? { action: { startsWith: query.action } } : {}), ...(query.actorId ? { actorId: query.actorId } : {}),
      ...((query.from || query.to) ? { createdAt: { ...(query.from ? { gte: new Date(query.from) } : {}), ...(query.to ? { lte: new Date(query.to) } : {}) } } : {}),
    };
    const [rows, total] = await Promise.all([
      getPrisma().auditLog.findMany({ where, orderBy: [{ createdAt: "desc" }, { id: "asc" }], skip: (query.page - 1) * query.limit, take: query.limit }),
      getPrisma().auditLog.count({ where }),
    ]);
    const ids = [...new Set(rows.map((r) => r.actorId).filter((v): v is string => Boolean(v)))];
    const actors = ids.length ? await getPrisma().user.findMany({ where: { id: { in: ids } }, select: { id: true, name: true } }) : [];
    const names = new Map(actors.map((a) => [a.id, a.name]));
    return { total, items: rows.map((r) => ({ id: r.id, action: r.action, actorId: r.actorId, actorName: r.actorId ? names.get(r.actorId) ?? null : null, actorRole: r.actorRole, targetType: r.targetType, targetId: r.targetId, metadata: r.metadata as Record<string, unknown>, createdAt: r.createdAt.toISOString() })) };
  },
  async listProjects(query) {
    const rows = await getPrisma().finalProject.findMany({
      where: query.status ? { status: query.status.toUpperCase() as "PROPOSED" | "APPROVED" | "COMPLETED" | "REJECTED" } : {},
      orderBy: { createdAt: "desc" }, take: 200,
      select: { id: true, title: true, status: true, student: { select: { id: true, name: true } }, supervisor: { select: { id: true, name: true } } },
    });
    return rows.map((r) => ({ id: r.id, title: r.title, status: r.status.toLowerCase(), student: r.student, supervisor: r.supervisor }));
  },
};
