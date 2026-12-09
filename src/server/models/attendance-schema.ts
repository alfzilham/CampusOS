import { z } from "zod";

const id = z.string().min(1).max(64);

export const checkInBodySchema = z.object({ token: z.string().min(10).max(300) }).strict();
export const attendanceQuerySchema = z.object({ offeringId: id.optional() });
export type AttendanceQuery = z.infer<typeof attendanceQuerySchema>;

export const createSessionBodySchema = z.object({
  meetingNumber: z.number().int().min(1).max(40),
  durationMinutes: z.number().int().min(5).max(240).default(30),
  opensAt: z.iso.datetime().optional(),
}).strict();
export type CreateSessionBody = z.infer<typeof createSessionBodySchema>;

export const sessionIdSchema = id;
export const offeringIdSchema = id;

export interface SessionDto { id: string; offeringId: string; meetingNumber: number; opensAt: string; closesAt: string; closedAt: string | null }

export interface AttendanceSummaryDto {
  offering: { id: string; code: string; title: string };
  sessionsHeld: number; present: number; permitted: number; sick: number; absent: number; percentage: number | null;
  records: { sessionId: string; meetingNumber: number; date: string; status: "present" | "permitted" | "sick" | "absent" }[];
}

export const markBodySchema = z.object({ status: z.enum(["present", "permitted", "sick", "absent"]) }).strict();
export type MarkBody = z.infer<typeof markBodySchema>;
export type AttendanceStatusDto = MarkBody["status"];

export interface SessionSummaryDto extends SessionDto { enrolled: number; present: number }

export interface SessionEntryDto {
  student: { id: string; name: string; npm: string | null };
  status: AttendanceStatusDto | null;
  method: "qr" | "manual" | null;
  markedAt: string | null;
}

export interface SessionDetailDto { session: SessionDto; entries: SessionEntryDto[] }

export interface CheckInResultDto { sessionId: string; offeringId: string; status: "present"; alreadyChecked: boolean; markedAt: string }
