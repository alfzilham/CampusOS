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
    const [tasks, notifications, terms, courses, events, enrollments, grades, attendance, submissions, finance, messages, files] = await Promise.all([
      prisma.task.findMany({ where: { ownerId }, orderBy: { postedAt: "desc" } }),
      prisma.notification.findMany({ where: { ownerId }, orderBy: { createdAt: "desc" } }),
      prisma.academicTerm.findMany({ where: { ownerId } }),
      prisma.course.findMany({ where: { ownerId } }),
      prisma.scheduleEvent.findMany({ where: { ownerId }, orderBy: { startsAt: "asc" } }),
      prisma.enrollment.findMany({
        where: { studentId: ownerId },
        orderBy: { createdAt: "asc" },
        select: { id: true, status: true, createdAt: true, droppedAt: true, offering: { select: { code: true, title: true, section: true, sks: true, semester: { select: { code: true, label: true } } } } },
      }),
      prisma.grade.findMany({
        where: { enrollment: { studentId: ownerId } },
        select: { id: true, score: true, letter: true, points: true, published: true, gradedAt: true, enrollment: { select: { offering: { select: { code: true, title: true } } } } },
      }),
      prisma.attendanceRecord.findMany({
        where: { studentId: ownerId },
        orderBy: { markedAt: "asc" },
        select: { id: true, status: true, method: true, markedAt: true, session: { select: { meetingNumber: true, opensAt: true, offering: { select: { code: true, title: true } } } } },
      }),
      prisma.submission.findMany({
        where: { studentId: ownerId },
        orderBy: { submittedAt: "asc" },
        select: { id: true, body: true, submittedAt: true, late: true, score: true, feedback: true, gradedAt: true, assignment: { select: { title: true, offering: { select: { code: true, title: true } } } }, attachments: { select: { id: true, name: true, contentType: true, size: true, createdAt: true } } },
      }),
      prisma.financeRecord.findMany({
        where: { studentId: ownerId },
        orderBy: { createdAt: "asc" },
        select: { id: true, description: true, amountIdr: true, status: true, dueOn: true, paidOn: true, reference: true, createdAt: true },
      }),
      prisma.message.findMany({
        where: { senderId: ownerId },
        orderBy: { createdAt: "asc" },
        select: { id: true, conversationId: true, body: true, createdAt: true, hiddenAt: true, attachment: { select: { id: true, name: true, contentType: true, size: true } } },
      }),
      prisma.mediaFile.findMany({
        where: { ownerId },
        orderBy: { createdAt: "asc" },
        select: { id: true, name: true, contentType: true, size: true, purpose: true, createdAt: true, deletedAt: true, submissionId: true },
      }),
    ]);
    const { notificationPreferences, studentProfile, ...account } = user;
    return {
      account,
      profile: studentProfile,
      notificationPreferences,
      tasks,
      notifications,
      schedule: { terms, courses, events },
      academics: { enrollments, grades, attendance, submissions, finance },
      messages,
      files,
    };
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
  async findOwnedFileKeys(userIds) {
    return getPrisma().mediaFile.findMany({ where: { ownerId: { in: userIds } }, select: { ownerId: true, key: true } }).then((rows) => rows.map((row) => ({ userId: row.ownerId, key: row.key })));
  },
  async deleteUsers(ids) {
    const result = await getPrisma().user.deleteMany({ where: { id: { in: ids } } });
    return result.count;
  },
};
