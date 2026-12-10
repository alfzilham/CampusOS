/** Campus time is Asia/Jakarta (UTC+7, no daylight saving). */
export const CAMPUS_UTC_OFFSET_MINUTES = 7 * 60;
const DAY_MS = 86_400_000;

export interface WeeklyMeeting { weekday: number; startMinute: number; endMinute: number; room: string | null; kind: "kuliah" | "praktikum" }
export interface Occurrence { index: number; date: string; startsAt: Date; endsAt: Date; room: string | null; kind: "kuliah" | "praktikum" }

/**
 * Expands weekly meetings (weekday 1 = Monday … 7 = Sunday, minutes after local midnight) into concrete
 * occurrences between the semester dates (inclusive) that overlap [from, to).
 */
export function expandMeetings(meetings: WeeklyMeeting[], semester: { startsOn: Date; endsOn: Date }, range?: { from: Date; to: Date }): Occurrence[] {
  const first = Date.UTC(semester.startsOn.getUTCFullYear(), semester.startsOn.getUTCMonth(), semester.startsOn.getUTCDate());
  const last = Date.UTC(semester.endsOn.getUTCFullYear(), semester.endsOn.getUTCMonth(), semester.endsOn.getUTCDate());
  const out: Occurrence[] = [];
  for (let day = first; day <= last; day += DAY_MS) {
    const isoWeekday = ((new Date(day).getUTCDay() + 6) % 7) + 1;
    meetings.forEach((meeting, index) => {
      if (meeting.weekday !== isoWeekday) return;
      const startsAt = new Date(day + (meeting.startMinute - CAMPUS_UTC_OFFSET_MINUTES) * 60_000);
      const endsAt = new Date(day + (meeting.endMinute - CAMPUS_UTC_OFFSET_MINUTES) * 60_000);
      if (range && (endsAt <= range.from || startsAt >= range.to)) return;
      out.push({ index, date: new Date(day).toISOString().slice(0, 10), startsAt, endsAt, room: meeting.room, kind: meeting.kind });
    });
  }
  return out.sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime() || a.index - b.index);
}
