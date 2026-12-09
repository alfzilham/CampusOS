import "server-only";
import { randomUUID } from "node:crypto";
import type { Prisma } from "../../generated/prisma/client";

type Tx = Prisma.TransactionClient;

const SOURCE = "CampusOS";

/** Gives a student a task for every existing assignment of a class they just joined. Safe to repeat (unique per owner and assignment). */
export async function materializeTasksForEnrollment(tx: Tx, offeringId: string, studentId: string) {
  const assignments = await tx.assignment.findMany({ where: { offeringId } });
  if (assignments.length === 0) return;
  await tx.task.createMany({
    skipDuplicates: true,
    data: assignments.map((a) => ({
      id: randomUUID(), ownerId: studentId, courseId: offeringId, title: a.title, instructions: a.instructions, category: a.category, points: a.points,
      postedAt: a.createdAt, dueAt: a.dueAt, allowLate: a.allowLate, source: SOURCE, assignmentId: a.id,
    })),
  });
}

export { SOURCE as ASSIGNMENT_TASK_SOURCE };
