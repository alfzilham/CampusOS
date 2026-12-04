import { describe, expect, it } from "vitest";
import {
  defaultNotificationPreferences,
  notificationPreferencesPatchSchema,
  parseNotificationPreferences,
} from "./notification-preference-schema";

describe("notification preference schemas", () => {
  it("fills missing persisted keys with defaults", () => {
    expect(parseNotificationPreferences({ email: false })).toEqual({ ...defaultNotificationPreferences, email: false });
  });

  it("ignores invalid persisted JSON and falls back to defaults", () => {
    expect(parseNotificationPreferences({ email: "false" })).toEqual(defaultNotificationPreferences);
  });

  it("accepts a non-empty patch and rejects unknown or empty patches", () => {
    expect(notificationPreferencesPatchSchema.safeParse({ email: false }).success).toBe(true);
    expect(notificationPreferencesPatchSchema.safeParse({}).success).toBe(false);
    expect(notificationPreferencesPatchSchema.safeParse({ email: false, ownerId: "someone-else" }).success).toBe(false);
    expect(notificationPreferencesPatchSchema.safeParse({ classes: { "class-1": false } }).success).toBe(true);
  });
});
