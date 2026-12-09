import { z } from "zod";

export const studentProfileInputSchema = z.object({
  npm: z.string().trim().regex(/^\d{6,20}$/, "NPM must contain 6 to 20 digits."),
  studyProgram: z.string().trim().min(2).max(100),
  cohort: z.number().int().min(2000).max(new Date().getUTCFullYear() + 1),
}).strict();

export type StudentProfileInput = z.infer<typeof studentProfileInputSchema>;

export interface StudentProfileDto extends StudentProfileInput {
  updatedAt: string;
}
