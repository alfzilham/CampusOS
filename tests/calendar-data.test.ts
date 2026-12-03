import { describe, expect, it } from "vitest";
import { mapCalendarEvents } from "../src/lib/calendar-data";

describe("mapCalendarEvents", () => {
  it("maps schedule events and due tasks with distinct identifiers", () => {
    const events = mapCalendarEvents(
      [{
        id: "shared-id",
        courseId: "course-1",
        title: "Pemrograman Dasar",
        kind: "kuliah",
        startsAt: "2026-12-03T03:00:00.000Z",
        endsAt: "2026-12-03T04:40:00.000Z",
        room: "Ruang 204",
        source: "seed",
        courseCode: "IF101",
        section: "A",
      }],
      [
        { id: "shared-id", courseId: "course-1", title: "Tugas algoritma", dueAt: "2026-12-04T16:00:00.000Z", source: "seed" },
        { id: "no-due-date", courseId: "course-1", title: "Tugas tanpa tenggat", dueAt: null, source: "seed" },
      ],
    );

    expect(events).toHaveLength(2);
    expect(events.map((event) => event.id)).toEqual(["schedule:shared-id", "task:shared-id"]);
    expect(events[0]).toMatchObject({ kind: "kuliah", courseCode: "IF101", section: "A" });
    expect(events[1]).toMatchObject({ kind: "tugas", taskId: "shared-id", title: "Tugas algoritma" });
    expect(events[0].startsAt.toISOString()).toBe("2026-12-03T03:00:00.000Z");
  });
});
