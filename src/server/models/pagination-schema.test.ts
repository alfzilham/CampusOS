import { describe, expect, it } from "vitest";
import { academicModuleListQuerySchema } from "./academic-module-schema";
import { classListQuerySchema } from "./class-schema";
import { notificationListQuerySchema } from "./notification-schema";
import { scheduleCourseQuerySchema, scheduleEventQuerySchema, scheduleTermQuerySchema } from "./schedule-schema";
import { taskListQuerySchema } from "./task-schema";

const pageBasedListSchemas = [
  academicModuleListQuerySchema,
  classListQuerySchema,
  notificationListQuerySchema,
  scheduleCourseQuerySchema,
  scheduleEventQuerySchema,
  scheduleTermQuerySchema,
  taskListQuerySchema,
];

describe("page based list query bounds", () => {
  it("allows the maximum shared offset and rejects the next row", () => {
    for (const schema of pageBasedListSchemas) {
      expect(schema.safeParse({ page: 101, limit: 100, termId: "term-1", from: "2026-01-01T00:00:00Z", to: "2026-02-01T00:00:00Z" }).success).toBe(true);
      const rejected = schema.safeParse({ page: 102, limit: 100, termId: "term-1", from: "2026-01-01T00:00:00Z", to: "2026-02-01T00:00:00Z" });
      expect(rejected.success).toBe(false);
      if (!rejected.success) expect(rejected.error.issues.some((issue) => issue.path[0] === "page")).toBe(true);
    }
  });

  it("rejects limits above the shared maximum", () => {
    for (const schema of pageBasedListSchemas) {
      expect(schema.safeParse({ page: 1, limit: 101, termId: "term-1", from: "2026-01-01T00:00:00Z", to: "2026-02-01T00:00:00Z" }).success).toBe(false);
    }
  });
});
