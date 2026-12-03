import { z } from "zod";

const pagination = {
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
};

const isoDateTime = z.iso.datetime({ offset: true }).transform((value) => new Date(value));

export const scheduleEventQuerySchema = z.object({
  ...pagination,
  from: isoDateTime,
  to: isoDateTime,
  courseId: z.string().min(1).max(64).optional(),
  kind: z.enum(["kuliah", "praktikum"]).optional(),
}).refine((query) => query.to > query.from, { path: ["to"], message: "The end date must be after the start date." });

export const scheduleCourseQuerySchema = z.object({
  ...pagination,
  termId: z.string().min(1).max(64),
  q: z.string().trim().max(100).default(""),
});

export type ScheduleEventQuery = z.infer<typeof scheduleEventQuerySchema>;
export type ScheduleCourseQuery = z.infer<typeof scheduleCourseQuerySchema>;
export type ScheduleKindDto = "kuliah" | "praktikum";
