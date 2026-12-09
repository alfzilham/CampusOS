import { z } from "zod";

const id = z.string().min(1).max(64);
export const docIdSchema = id;

export const rpsInputSchema = z.object({
  objectives: z.string().trim().min(10).max(5000),
  weeks: z.array(z.object({
    week: z.number().int().min(1).max(20),
    topic: z.string().trim().min(2).max(200),
    method: z.string().trim().max(100).optional(),
    assessment: z.string().trim().max(200).optional(),
  }).strict()).min(1).max(20).refine((weeks) => new Set(weeks.map((w) => w.week)).size === weeks.length, "Week numbers must be unique."),
  references: z.array(z.string().trim().min(2).max(300)).max(20).default([]),
}).strict();
export type RpsInput = z.infer<typeof rpsInputSchema>;

export const contractInputSchema = z.object({
  body: z.string().trim().min(10).max(10000),
  grading: z.array(z.object({ component: z.string().trim().min(2).max(100), weightPercent: z.number().int().min(1).max(100) }).strict()).min(1).max(15)
    .refine((items) => items.reduce((sum, i) => sum + i.weightPercent, 0) === 100, "Grading weights must add up to 100."),
  minAttendancePercent: z.number().int().min(0).max(100).default(75),
}).strict();
export type ContractInput = z.infer<typeof contractInputSchema>;

const date = z.iso.date();
export const calendarQuerySchema = z.object({
  from: date.optional(), to: date.optional(), semesterId: id.optional(),
}).refine((q) => !q.from || !q.to || q.from <= q.to, "from must not be after to");
export type CalendarQuery = z.infer<typeof calendarQuerySchema>;

export const calendarInputSchema = z.object({
  title: z.string().trim().min(2).max(200),
  kind: z.enum(["academic", "holiday", "exam", "krs", "other"]).default("academic"),
  startsOn: date,
  endsOn: date.optional(),
  semesterId: id.optional(),
}).strict().refine((e) => !e.endsOn || e.endsOn >= e.startsOn, "endsOn must not be before startsOn");
export type CalendarInput = z.infer<typeof calendarInputSchema>;

export interface RpsDto extends RpsInput { offeringId: string; updatedAt: string }
export interface ContractDto extends ContractInput { offeringId: string; updatedAt: string }
export interface CalendarEventDto { id: string; semesterId: string | null; title: string; kind: CalendarInput["kind"]; startsOn: string; endsOn: string | null }
