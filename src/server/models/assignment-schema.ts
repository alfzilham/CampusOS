import type { MediaDto } from "./media-schema";
import { z } from "zod";

const id = z.string().min(1).max(64);
export const assignmentIdSchema = id;

export const assignmentCreateSchema = z.object({
  title: z.string().trim().min(3).max(150),
  instructions: z.string().trim().min(5).max(10000),
  category: z.string().trim().min(2).max(40).default("Tugas"),
  points: z.number().int().min(1).max(1000).nullable().optional(),
  dueAt: z.iso.datetime({ offset: true }).nullable().optional(),
  allowLate: z.boolean().default(false),
}).strict();
export type AssignmentCreate = z.infer<typeof assignmentCreateSchema>;

export const assignmentPatchSchema = z.object({
  title: z.string().trim().min(3).max(150).optional(),
  instructions: z.string().trim().min(5).max(10000).optional(),
  points: z.number().int().min(1).max(1000).nullable().optional(),
  dueAt: z.iso.datetime({ offset: true }).nullable().optional(),
  allowLate: z.boolean().optional(),
}).strict().refine((b) => Object.keys(b).length > 0, "At least one field is required");
export type AssignmentPatch = z.infer<typeof assignmentPatchSchema>;

export const MAX_SUBMISSION_ATTACHMENTS = 3;
export const submissionBodySchema = z.object({
  body: z.string().trim().min(1).max(10000),
  attachmentIds: z.array(z.string().min(1).max(64)).max(MAX_SUBMISSION_ATTACHMENTS).refine((ids) => new Set(ids).size === ids.length, "Attachments must be unique.").default([]),
}).strict();
export type SubmissionInput = z.infer<typeof submissionBodySchema>;

export const gradeBodySchema = z.object({ score: z.number().min(0).max(1000), feedback: z.string().trim().max(3000).optional() }).strict();
export type GradeInput = z.infer<typeof gradeBodySchema>;

export interface AssignmentDto {
  id: string; offeringId: string; title: string; instructions: string; category: string; points: number | null;
  dueAt: string | null; allowLate: boolean; createdAt: string;
}
export interface AssignmentSummaryDto extends AssignmentDto { enrolled: number; submitted: number; graded: number }

export interface SubmissionDto {
  body: string; submittedAt: string; late: boolean; score: number | null; feedback: string | null; gradedAt: string | null;
  attachments: MediaDto[];
}
export interface AssignmentRosterEntryDto { student: { id: string; name: string; npm: string | null }; submission: SubmissionDto | null }
export interface AssignmentDetailDto { assignment: AssignmentDto; entries: AssignmentRosterEntryDto[] }
