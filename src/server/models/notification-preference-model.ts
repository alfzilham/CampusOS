import "server-only";
import { getPrisma } from "../db/prisma";
import {
  defaultNotificationPreferences,
  parseNotificationPreferences,
  type NotificationPreferences,
  type NotificationPreferencesPatch,
} from "./notification-preference-schema";

export async function getOwnedNotificationPreferences(ownerId: string): Promise<NotificationPreferences> {
  const user = await getPrisma().user.findUnique({
    where: { id: ownerId },
    select: { notificationPreferences: true },
  });
  return user ? parseNotificationPreferences(user.notificationPreferences) : defaultNotificationPreferences;
}

export async function findOwnedCourseIds(ownerId: string, ids: string[]): Promise<string[]> {
  if (ids.length === 0) return [];
  const courses = await getPrisma().course.findMany({
    where: { ownerId, id: { in: ids } },
    select: { id: true },
  });
  return courses.map((course) => course.id);
}

export async function updateOwnedNotificationPreferences(
  ownerId: string,
  patch: NotificationPreferencesPatch,
): Promise<NotificationPreferences | null> {
  const { classes = {}, ...topLevel } = patch;
  const rows = await getPrisma().$queryRaw<Array<{ notificationPreferences: unknown }>>`
    UPDATE "user"
    SET "notificationPreferences" =
      COALESCE("notificationPreferences", '{}'::jsonb) || ${JSON.stringify(topLevel)}::jsonb ||
      jsonb_build_object(
        'classes',
        COALESCE("notificationPreferences"->'classes', '{}'::jsonb) || ${JSON.stringify(classes)}::jsonb
      )
    WHERE "id" = ${ownerId}
    RETURNING "notificationPreferences"
  `;
  const updated = rows[0];
  return updated ? parseNotificationPreferences(updated.notificationPreferences) : null;
}
