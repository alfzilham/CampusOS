import { z } from "zod";
import type { MediaDto } from "./media-schema";

const id = z.string().min(1).max(64);
export const chatIdSchema = id;

export const MAX_MESSAGE_LENGTH = 2000;

export const openDirectSchema = z.object({ userId: id }).strict();
export const blockSchema = z.object({ userId: id }).strict();

export const sendMessageSchema = z.object({
  body: z.string().trim().min(1).max(MAX_MESSAGE_LENGTH),
  attachmentId: id.optional(),
}).strict();
export type SendMessageInput = z.infer<typeof sendMessageSchema>;

export const messagesQuerySchema = z.object({
  // `page` and `limit` are required by the paginated handler shape only when `paginated` is set; messages use cursors instead.
  after: z.coerce.number().int().min(0).optional(),
  before: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
}).refine((q) => !(q.after !== undefined && q.before !== undefined), "Use either after or before.");
export type MessagesQuery = z.infer<typeof messagesQuerySchema>;

export const peopleQuerySchema = z.object({ q: z.string().trim().max(100).default(""), limit: z.coerce.number().int().min(1).max(50).default(20) });
export type PeopleQuery = z.infer<typeof peopleQuerySchema>;

export const readSchema = z.object({ upToSeq: z.number().int().min(0).optional() }).strict();

export interface PersonDto { id: string; name: string; role: "student" | "assistant" | "lecturer" }

export interface MessageDto {
  id: string; seq: number; conversationId: string;
  sender: { id: string; name: string };
  /** Null when a moderator hid the message. */
  body: string | null; hidden: boolean; attachment: MediaDto | null; createdAt: string;
}

export interface ConversationDto {
  id: string; kind: "direct" | "class";
  /** Class title for groups, the other person's name for direct chats. */
  title: string; subtitle: string | null; offeringId: string | null;
  peer: PersonDto | null;
  last: { body: string | null; senderName: string; createdAt: string } | null;
  unread: number; lastMessageAt: string | null;
}
