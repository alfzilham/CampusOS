import { z } from "zod";

export const assistantAddSchema = z.object({ npm: z.string().trim().regex(/^\d{6,20}$/) }).strict();

export interface AssistantDto { id: string; name: string; npm: string | null; assignedAt: string }
export interface AssistedOfferingDto {
  id: string; code: string; title: string; section: string; semesterLabel: string; room: string | null; enrolledCount: number;
  meetings: { weekday: number; startMinute: number; endMinute: number; room: string | null; kind: "kuliah" | "praktikum" }[];
}
export interface ScheduleSlotDto {
  offeringId: string; code: string; title: string; section: string; weekday: number; startMinute: number; endMinute: number; room: string | null; kind: "kuliah" | "praktikum";
}
