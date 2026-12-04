import { z } from "zod";
import { paginationShape, validatePaginationBounds } from "./pagination-schema";

export const notificationKindSchema = z.enum(["tugas", "kelas", "absensi"]);

export const notificationListQuerySchema = z.object({
  ...paginationShape,
  unreadOnly: z.enum(["true", "false"]).transform((value) => value === "true").optional(),
}).superRefine(validatePaginationBounds);

export const notificationIdSchema = z.string().min(1).max(64);
export const notificationReadUpdateSchema = z.object({ read: z.boolean() }).strict();

export type NotificationKindDto = z.infer<typeof notificationKindSchema>;
export type NotificationListQuery = z.infer<typeof notificationListQuerySchema>;
export type NotificationReadUpdate = z.infer<typeof notificationReadUpdateSchema>;

/** Notifications may navigate only to same-origin application routes. */
export function safeNotificationHref(value: string | null): string | null {
  if (!value || value.startsWith("//") || value.includes("\\") || /[\u0000-\u001f\u007f]/.test(value)) return null;
  try {
    const base = "https://campusos.invalid";
    const target = new URL(value, base);
    if (target.origin !== base || (target.pathname !== "/app" && !target.pathname.startsWith("/app/"))) return null;
    return `${target.pathname}${target.search}${target.hash}`;
  } catch {
    return null;
  }
}
