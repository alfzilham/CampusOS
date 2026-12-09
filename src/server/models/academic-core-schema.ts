import { z } from "zod";
import { paginationShape, validatePaginationBounds } from "./pagination-schema";

const id = z.string().min(1).max(64);

export const offeringListQuerySchema = z.object({
  ...paginationShape,
  semesterId: id.optional(),
  q: z.string().trim().max(100).optional(),
}).superRefine(validatePaginationBounds);
export type OfferingListQuery = z.infer<typeof offeringListQuerySchema>;

export const enrollmentListQuerySchema = z.object({ semesterId: id.optional() });
export type EnrollmentListQuery = z.infer<typeof enrollmentListQuerySchema>;

export const enrollBodySchema = z.union([
  z.object({ offeringId: id }).strict(),
  z.object({ joinCode: z.string().trim().min(4).max(32) }).strict(),
]);
export type EnrollBody = z.infer<typeof enrollBodySchema>;

export const idParamSchema = id;

export interface SemesterDto {
  id: string; code: string; label: string; startsOn: string; endsOn: string;
  krsOpensAt: string; krsClosesAt: string; active: boolean;
}

export interface MeetingDto { weekday: number; startMinute: number; endMinute: number; room: string | null; kind: "kuliah" | "praktikum" }

export interface OfferingDto {
  id: string; semesterId: string; code: string; title: string; section: string; sks: number;
  lecturerName: string | null; room: string | null; capacity: number | null; enrolledCount: number;
  archived: boolean; meetings: MeetingDto[];
}

export interface EnrollmentDto {
  id: string; status: "enrolled" | "dropped"; enrolledAt: string; offering: OfferingDto;
}

export interface KrsDto { semesterId: string | null; totalSks: number; maxSks: number; enrollments: EnrollmentDto[] }
