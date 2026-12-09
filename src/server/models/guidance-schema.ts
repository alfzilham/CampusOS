import { z } from "zod";

const id = z.string().min(1).max(64);
export const guidanceIdSchema = id;

export const consultationCreateSchema = z.object({
  topic: z.string().trim().min(3).max(150),
  message: z.string().trim().min(10).max(2000),
}).strict();
export type ConsultationCreate = z.infer<typeof consultationCreateSchema>;

export const consultationStatusQuerySchema = z.object({ status: z.enum(["requested", "scheduled", "completed", "cancelled"]).optional() });
export type ConsultationStatusQuery = z.infer<typeof consultationStatusQuerySchema>;

export const consultationUpdateSchema = z.object({
  status: z.enum(["scheduled", "completed", "cancelled"]),
  scheduledAt: z.iso.datetime().optional(),
  note: z.string().trim().max(2000).optional(),
}).strict().refine((b) => b.status !== "scheduled" || !!b.scheduledAt, "scheduledAt is required when scheduling");
export type ConsultationUpdate = z.infer<typeof consultationUpdateSchema>;

export const projectProposalSchema = z.object({
  title: z.string().trim().min(5).max(200),
  abstract: z.string().trim().min(30).max(4000),
}).strict();
export type ProjectProposal = z.infer<typeof projectProposalSchema>;

export const projectLogSchema = z.object({
  summary: z.string().trim().min(5).max(3000),
  entryDate: z.iso.date().optional(),
}).strict();
export type ProjectLogInput = z.infer<typeof projectLogSchema>;

export const projectDecisionSchema = z.object({
  decision: z.enum(["approve", "reject", "complete"]),
  note: z.string().trim().max(2000).optional(),
}).strict();
export type ProjectDecision = z.infer<typeof projectDecisionSchema>;

export const assignSchema = z.object({ advisorId: id }).strict();
export const assignSupervisorSchema = z.object({ supervisorId: id }).strict();

export type ConsultationStatusDto = "requested" | "scheduled" | "completed" | "cancelled";

export interface ConsultationDto {
  id: string; topic: string; message: string; status: ConsultationStatusDto; scheduledAt: string | null; advisorNote: string | null; createdAt: string;
  advisorName: string | null;
}
export interface AdvisorConsultationDto extends ConsultationDto { student: { id: string; name: string } }

export type ProjectStatusDto = "proposed" | "approved" | "completed" | "rejected";
export interface ProjectLogDto { id: string; entryDate: string; summary: string; authorRole: "student" | "supervisor" }
export interface FinalProjectDto {
  id: string; title: string; abstract: string; status: ProjectStatusDto; decisionNote: string | null;
  supervisorName: string | null; createdAt: string; logs: ProjectLogDto[];
}
export interface SupervisedProjectDto extends FinalProjectDto { student: { id: string; name: string } }
