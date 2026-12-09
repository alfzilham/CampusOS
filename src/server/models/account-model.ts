import "server-only";
import { getPrisma } from "../db/prisma";
import type { AccountRepository } from "../services/account-service";

export const accountRepository: AccountRepository = {
  async gatherExport(ownerId) {
    const prisma = getPrisma();
    const user = await prisma.user.findUnique({
      where: { id: ownerId },
      select: { id: true, name: true, email: true, emailVerified: true, username: true, role: true, createdAt: true, notificationPreferences: true, studentProfile: { select: { npm: true, studyProgram: true, cohort: true } } },
    });
    if (!user) return null;
    const [tasks, notifications, terms, courses, events] = await Promise.all([
      prisma.task.findMany({ where: { ownerId }, orderBy: { postedAt: "desc" } }),
      prisma.notification.findMany({ where: { ownerId }, orderBy: { createdAt: "desc" } }),
      prisma.academicTerm.findMany({ where: { ownerId } }),
      prisma.course.findMany({ where: { ownerId } }),
      prisma.scheduleEvent.findMany({ where: { ownerId }, orderBy: { startsAt: "asc" } }),
    ]);
    const { notificationPreferences, studentProfile, ...account } = user;
    return { account, profile: studentProfile, notificationPreferences, tasks, notifications, schedule: { terms, courses, events } };
  },
  async getDeletionRequestedAt(ownerId) {
    const user = await getPrisma().user.findUnique({ where: { id: ownerId }, select: { deletionRequestedAt: true } });
    return user?.deletionRequestedAt ?? null;
  },
  async setDeletionRequestedAt(ownerId, value) {
    await getPrisma().user.update({ where: { id: ownerId }, data: { deletionRequestedAt: value } });
  },
  async revokeAllSessions(ownerId) {
    await getPrisma().session.deleteMany({ where: { userId: ownerId } });
  },
  async findExpiredDeletionIds(cutoff) {
    const rows = await getPrisma().user.findMany({ where: { deletionRequestedAt: { lt: cutoff } }, select: { id: true } });
    return rows.map((row) => row.id);
  },
  async deleteUsers(ids) {
    const result = await getPrisma().user.deleteMany({ where: { id: { in: ids } } });
    return result.count;
  },
};
