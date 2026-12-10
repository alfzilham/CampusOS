import { describe, expect, it } from "vitest";
import { expandMeetings } from "./meeting-occurrences";

const semester = { startsOn: new Date("2026-12-07T00:00:00Z"), endsOn: new Date("2026-12-20T00:00:00Z") }; // Monday to Sunday, two weeks

describe("expandMeetings", () => {
  it("creates one occurrence per week on the right weekday in campus time", () => {
    const result = expandMeetings([{ weekday: 1, startMinute: 8 * 60, endMinute: 9 * 60 + 40, room: "A1", kind: "kuliah" }], semester);
    expect(result.map((o) => o.startsAt.toISOString())).toEqual(["2026-12-07T01:00:00.000Z", "2026-12-14T01:00:00.000Z"]);
    expect(result[0]).toMatchObject({ date: "2026-12-07", room: "A1", kind: "kuliah", endsAt: new Date("2026-12-07T02:40:00.000Z") });
  });

  it("includes the last semester day, handles Sunday and sorts across meetings", () => {
    const result = expandMeetings([
      { weekday: 7, startMinute: 600, endMinute: 660, room: null, kind: "praktikum" },
      { weekday: 3, startMinute: 420, endMinute: 480, room: null, kind: "kuliah" },
    ], semester);
    expect(result.map((o) => o.date)).toEqual(["2026-12-09", "2026-12-13", "2026-12-16", "2026-12-20"]);
  });

  it("keeps only occurrences overlapping the requested range", () => {
    const meetings = [{ weekday: 1, startMinute: 480, endMinute: 540, room: null, kind: "kuliah" as const }];
    const range = { from: new Date("2026-12-10T00:00:00Z"), to: new Date("2026-12-21T00:00:00Z") };
    expect(expandMeetings(meetings, semester, range).map((o) => o.date)).toEqual(["2026-12-14"]);
    expect(expandMeetings(meetings, semester, { from: new Date("2027-01-01T00:00:00Z"), to: new Date("2027-02-01T00:00:00Z") })).toEqual([]);
  });
});
