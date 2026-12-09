import { z } from "zod";

const id = z.string().min(1).max(64);
export const classIdSchema = id;

export const offeringPatchSchema = z.object({
  room: z.string().trim().max(60).nullable().optional(),
  capacity: z.number().int().min(1).max(1000).nullable().optional(),
}).strict().refine((b) => Object.keys(b).length > 0, "At least one field is required");
export type OfferingPatch = z.infer<typeof offeringPatchSchema>;

export const rosterAddSchema = z.object({ npm: z.string().trim().regex(/^\d{6,20}$/) }).strict();
export const announcementCreateSchema = z.object({
  title: z.string().trim().min(3).max(150),
  body: z.string().trim().min(5).max(5000),
}).strict();
export type AnnouncementCreate = z.infer<typeof announcementCreateSchema>;

export interface LecturerOfferingDto {
  id: string; semesterId: string; semesterLabel: string; code: string; title: string; section: string; sks: number;
  room: string | null; capacity: number | null; enrolledCount: number; archived: boolean; lecturerName: string | null;
  joinCode: string;
  meetings: { weekday: number; startMinute: number; endMinute: number; room: string | null; kind: "kuliah" | "praktikum" }[];
}

export interface RosterEntryDto { enrollmentId: string; enrolledAt: string; student: { id: string; name: string; npm: string | null } }
export interface AnnouncementDto { id: string; title: string; body: string; createdAt: string; authorName: string | null }
