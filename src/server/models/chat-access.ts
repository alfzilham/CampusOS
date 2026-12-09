import "server-only";
import { getPrisma } from "../db/prisma";

/** Whether the user is enrolled in, teaches or assists in the class. */
export async function isParticipant(offeringId: string, userId: string): Promise<boolean> {
  const prisma = getPrisma();
  const [enrolled, taught, assisting] = await Promise.all([
    prisma.enrollment.count({ where: { offeringId, studentId: userId, status: "ENROLLED" } }),
    prisma.classOffering.count({ where: { id: offeringId, lecturerId: userId } }),
    prisma.labAssignment.count({ where: { offeringId, assistantId: userId } }),
  ]);
  return enrolled + taught + assisting > 0;
}

/** Direct chats: the user is a member. Class groups: the user is a participant of the class. */
export async function canAccessConversation(conversationId: string, userId: string): Promise<boolean> {
  const c = await getPrisma().conversation.findUnique({ where: { id: conversationId }, select: { kind: true, offeringId: true } });
  if (!c) return false;
  if (c.kind === "DIRECT") return (await getPrisma().conversationMember.count({ where: { conversationId, userId } })) > 0;
  return c.offeringId ? isParticipant(c.offeringId, userId) : false;
}

/** Whether the user may read the conversation a message belongs to. Hidden messages are not readable by participants. */
export async function canReadMessage(userId: string, messageId: string): Promise<boolean> {
  const message = await getPrisma().message.findUnique({ where: { id: messageId }, select: { conversationId: true, hiddenAt: true } });
  return message !== null && message.hiddenAt === null && canAccessConversation(message.conversationId, userId);
}
