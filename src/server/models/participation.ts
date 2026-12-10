import "server-only";
import type { Prisma } from "../../generated/prisma/client";
import { getPrisma } from "../db/prisma";
import type { WeeklyMeeting } from "./meeting-occurrences";

const select = {
  id: true, code: true, title: true, section: true, sks: true, archived: true, room: true,
  semester: { select: { id: true, label: true, active: true, startsOn: true, endsOn: true } },
  meetings: { orderBy: [{ weekday: "asc" as const }, { startMinute: "asc" as const }], select: { weekday: true, startMinute: true, endMinute: true, room: true, kind: true } },
} satisfies Prisma.ClassOfferingSelect;

export interface ParticipatedOffering {
  id: string; code: string; title: string; section: string; sks: number; archived: boolean;
  semester: { id: string; label: string; active: boolean; startsOn: Date; endsOn: Date };
  meetings: WeeklyMeeting[];
}

/**
 * Classes the person takes part in from the shared academic model: enrolled (not dropped), teaching or assisting.
 * This replaces the per-user `academic_term`/`course`/`schedule_event` copies.
 */
export async function participatedOfferings(userId: string): Promise<ParticipatedOffering[]> {
  const rows = await getPrisma().classOffering.findMany({
    where: { OR: [{ enrollments: { some: { studentId: userId, status: "ENROLLED" } } }, { lecturerId: userId }, { assistants: { some: { assistantId: userId } } }] },
    select,
    orderBy: [{ code: "asc" }, { section: "asc" }, { id: "asc" }],
  });
  return rows.map((o) => ({
    ...o,
    meetings: o.meetings.map((m) => ({ weekday: m.weekday, startMinute: m.startMinute, endMinute: m.endMinute, room: m.room ?? o.room, kind: m.kind === "PRAKTIKUM" ? "praktikum" : "kuliah" })),
  }));
}
