import "server-only";
import type { NotificationKind as DatabaseNotificationKind } from "../../generated/prisma/client";
import { getPrisma } from "../db/prisma";
import type { NotificationKindDto, NotificationListQuery } from "./notification-schema";
import { safeNotificationHref } from "./notification-schema";

const apiKind: Record<DatabaseNotificationKind, NotificationKindDto> = {
  TASK: "tugas",
  CLASS: "kelas",
  ATTENDANCE: "absensi",
};

interface NotificationRecord {
  id: string;
  kind: DatabaseNotificationKind;
  title: string;
  body: string;
  href: string | null;
  createdAt: Date;
  readAt: Date | null;
}

export interface NotificationDto {
  id: string;
  kind: NotificationKindDto;
  title: string;
  body: string;
  href: string | null;
  createdAt: string;
  read: boolean;
  readAt: string | null;
}

export interface NotificationReadStateDto { id: string; read: boolean; readAt: string | null }
export interface NotificationPage { items: NotificationDto[]; total: number }

function toDto(record: NotificationRecord): NotificationDto {
  return {
    id: record.id,
    kind: apiKind[record.kind],
    title: record.title,
    body: record.body,
    href: safeNotificationHref(record.href),
    createdAt: record.createdAt.toISOString(),
    read: record.readAt !== null,
    readAt: record.readAt?.toISOString() ?? null,
  };
}

export async function listOwnedNotifications(ownerId: string, query: NotificationListQuery): Promise<NotificationPage> {
  const prisma = getPrisma();
  const where = { ownerId, ...(query.unreadOnly ? { readAt: null } : {}) };
  const [records, total] = await prisma.$transaction([
    prisma.notification.findMany({
      where,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      skip: (query.page - 1) * query.limit,
      take: query.limit,
    }),
    prisma.notification.count({ where }),
  ]);
  return { items: records.map(toDto), total };
}

export async function updateOwnedNotificationReadState(ownerId: string, id: string, read: boolean): Promise<NotificationReadStateDto | null> {
  const prisma = getPrisma();
  const result = await prisma.notification.updateMany({
    where: { id, ownerId, ...(read ? { readAt: null } : {}) },
    data: { readAt: read ? new Date() : null },
  });
  if (!result.count && !read) return null;
  const record = await prisma.notification.findFirst({ where: { id, ownerId }, select: { id: true, readAt: true } });
  return record ? { id: record.id, read: record.readAt !== null, readAt: record.readAt?.toISOString() ?? null } : null;
}

export async function markAllOwnedNotificationsRead(ownerId: string): Promise<number> {
  const result = await getPrisma().notification.updateMany({
    where: { ownerId, readAt: null },
    data: { readAt: new Date() },
  });
  return result.count;
}
