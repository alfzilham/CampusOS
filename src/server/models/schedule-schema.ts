import { z } from "zod";
import { paginationShape, validatePaginationBounds } from "./pagination-schema";

export const scheduleTermQuerySchema = z.object({
  ...paginationShape,
  limit: z.coerce.number().int().min(1).max(100).default(100),
}).superRefine(validatePaginationBounds);

const isoDateTime = z.iso.datetime({ offset: true }).transform((value) => new Date(value));

export const scheduleEventQuerySchema = z.object({
  ...paginationShape,
  from: isoDateTime,
  to: isoDateTime,
  courseId: z.string().min(1).max(64).optional(),
  kind: z.enum(["kuliah", "praktikum"]).optional(),
}).superRefine((query, context) => {
  validatePaginationBounds(query, context);
  if (query.to <= query.from) context.addIssue({ code: "custom", path: ["to"], message: "The end date must be after the start date." });
});

export const scheduleCourseQuerySchema = z.object({
  ...paginationShape,
  termId: z.string().min(1).max(64),
  q: z.string().trim().max(100).default(""),
}).superRefine(validatePaginationBounds);

export type ScheduleEventQuery = z.infer<typeof scheduleEventQuerySchema>;
export type ScheduleCourseQuery = z.infer<typeof scheduleCourseQuerySchema>;
export type ScheduleKindDto = "kuliah" | "praktikum";
