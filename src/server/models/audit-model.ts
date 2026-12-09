import "server-only";
import { getPrisma } from "../db/prisma";
import type { Prisma } from "../../generated/prisma/client";
import type { AuditRepository } from "../services/audit-service";

export const auditRepository: AuditRepository = {
  async insert(record) {
    await getPrisma().auditLog.create({ data: { ...record, metadata: record.metadata as Prisma.InputJsonObject } });
  },
  async deleteOlderThan(cutoff) {
    const result = await getPrisma().auditLog.deleteMany({ where: { createdAt: { lt: cutoff } } });
    return result.count;
  },
};
