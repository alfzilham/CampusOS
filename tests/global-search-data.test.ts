import { describe, expect, it } from "vitest";
import { searchDemoGlobalSearchData, searchOwnedGlobalSearchData, type DemoGlobalSearchData, type OwnedGlobalSearchData } from "../src/lib/global-search-data";

const demoData: DemoGlobalSearchData = {
  classes: [{ id: "demo-class", code: "IF200", title: "Logika Digital", archived: false }],
  tasks: [{ id: "demo-task", courseId: "demo-class", title: "Laporan rangkaian" }],
  events: [{ kind: "kuliah", title: "Logika Digital", startsAt: new Date("2026-12-04T02:00:00.000Z") }],
};

const data: OwnedGlobalSearchData = {
  classes: [
    {
      id: "class-owned",
      courseId: "course-owned",
      termId: "term-1",
      termLabel: "2026/2027 Ganjil",
      code: "IF101",
      title: "Logika Informatika",
      section: "A",
      sks: 3,
      archived: false,
      source: "CampusOS",
      events: [{ startsAt: "2026-12-04T02:00:00.000Z", endsAt: "2026-12-04T03:00:00.000Z", room: "A1", kind: "kuliah" }],
    },
    {
      id: "class-archived",
      courseId: "course-archived",
      termId: "term-0",
      termLabel: "2025/2026 Genap",
      code: "IF099",
      title: "Algoritma Dasar",
      section: "B",
      sks: 3,
      archived: true,
      source: "CampusOS",
      events: [],
    },
  ],
  tasks: [
    {
      id: "task-owned",
      courseId: "course-owned",
      title: "Laporan praktikum",
    },
  ],
  events: [
    {
      id: "event-owned",
      courseId: "course-owned",
      title: "Kuliah Logika Informatika",
      startsAt: "2026-12-04T02:00:00.000Z",
      courseCode: "IF101",
      section: "A",
    },
  ],
};

describe("searchOwnedGlobalSearchData", () => {
  it("returns only matching API records and links to their authenticated resources", () => {
    const results = searchOwnedGlobalSearchData(data, "logika");

    expect(results.classes).toEqual([
      { to: "/app/kelas/class-owned", title: "Logika Informatika", meta: "IF101" },
    ]);
    expect(results.tasks).toEqual([]);
    expect(results.events).toEqual([
      expect.objectContaining({ to: "/app/kalender", title: "Kuliah Logika Informatika" }),
    ]);
  });

  it("searches task titles and labels them with the matching owned class", () => {
    expect(searchOwnedGlobalSearchData(data, "laporan").tasks).toEqual([
      { to: "/app/tugas/task-owned", title: "Laporan praktikum", meta: "Logika Informatika" },
    ]);
  });

  it("supports archived classes and returns no records for an empty query", () => {
    expect(searchOwnedGlobalSearchData(data, "IF099").classes[0]).toEqual({
      to: "/app/kelas/class-archived",
      title: "Algoritma Dasar",
      meta: "IF099 · Diarsipkan",
    });
    expect(searchOwnedGlobalSearchData(data, " ")).toEqual({ classes: [], tasks: [], events: [] });
  });
});

describe("searchDemoGlobalSearchData", () => {
  it("builds fixture-backed class, task, and schedule results for demo mode", () => {
    expect(searchDemoGlobalSearchData(demoData, "logika")).toMatchObject({
      classes: [{ to: "/app/kelas/demo-class", title: "Logika Digital", meta: "IF200" }],
      tasks: [],
      events: [{ to: "/app/kalender", title: "Logika Digital" }],
    });
    expect(searchDemoGlobalSearchData(demoData, "laporan").tasks).toEqual([
      { to: "/app/tugas/demo-task", title: "Laporan rangkaian", meta: "Logika Digital" },
    ]);
  });
});
