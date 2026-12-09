import { z } from "zod";
import { paginationShape, validatePaginationBounds } from "./pagination-schema";

export const gradeQuerySchema = z.object({ semesterId: z.string().min(1).max(64).optional() });
export type GradeQuery = z.infer<typeof gradeQuerySchema>;

export const financeQuerySchema = z.object({
  ...paginationShape,
  status: z.enum(["billed", "paid", "overdue", "waived"]).optional(),
}).superRefine(validatePaginationBounds);
export type FinanceQuery = z.infer<typeof financeQuerySchema>;

export interface GradeRow {
  enrollmentId: string;
  semesterId: string;
  semesterCode: string;
  semesterLabel: string;
  code: string;
  title: string;
  sks: number;
  score: number | null;
  letter: string | null;
  points: number | null;
}

export interface KhsSemesterDto {
  semesterId: string; semesterCode: string; semesterLabel: string;
  sks: number; ips: number | null;
  items: { enrollmentId: string; code: string; title: string; sks: number; score: number | null; letter: string | null; points: number | null }[];
}

export interface KhsDto { semesters: KhsSemesterDto[]; ipk: number | null; totalSks: number }

export interface StudentCardDto {
  name: string; npm: string; studyProgram: string; cohort: number;
  status: "active" | "inactive"; semesterLabel: string | null; validUntil: string | null;
}

export interface FinanceRecordDto {
  id: string; description: string; amountIdr: number; status: "billed" | "paid" | "overdue" | "waived";
  dueOn: string | null; paidOn: string | null; reference: string | null; createdAt: string;
}

export interface FinanceDto { outstandingIdr: number; records: FinanceRecordDto[] }
