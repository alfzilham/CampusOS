import { z } from "zod";

export const notificationPreferenceKeys = [
  "email",
  "kom-post",
  "kom-mention",
  "kom-private",
  "tugas",
  "nilai",
  "undangan",
  "pengingat",
] as const;

export const notificationPreferencesSchema = z.object({
  email: z.boolean(),
  "kom-post": z.boolean(),
  "kom-mention": z.boolean(),
  "kom-private": z.boolean(),
  tugas: z.boolean(),
  nilai: z.boolean(),
  undangan: z.boolean(),
  pengingat: z.boolean(),
  classes: z.record(z.string().min(1).max(64), z.boolean()),
}).strict();

export const notificationPreferencesPatchSchema = notificationPreferencesSchema.partial().strict().refine(
  (preferences) => Object.keys(preferences).length > 0,
  "At least one notification preference is required.",
);

export type NotificationPreferences = z.infer<typeof notificationPreferencesSchema>;
export type NotificationPreferencesPatch = z.infer<typeof notificationPreferencesPatchSchema>;

export const defaultNotificationPreferences: NotificationPreferences = {
  email: true,
  "kom-post": true,
  "kom-mention": true,
  "kom-private": true,
  tugas: true,
  nilai: true,
  undangan: true,
  pengingat: true,
  classes: {},
};

export function parseNotificationPreferences(value: unknown): NotificationPreferences {
  const parsed = notificationPreferencesSchema.partial().safeParse(value);
  return { ...defaultNotificationPreferences, ...(parsed.success ? parsed.data : {}) };
}
