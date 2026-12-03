import { describe, expect, it } from "vitest";
import { tasksForCourse, type ApiClassTask } from "../src/lib/classes-data";

describe("tasksForCourse", () => {
  it("keeps only tasks belonging to the selected owner-scoped course", () => {
    const tasks: ApiClassTask[] = [
      { id: "task-1", courseId: "if101", title: "Tugas satu", category: "Tugas", dueAt: null, status: "assigned" },
      { id: "task-2", courseId: "ma101", title: "Tugas lain", category: "Tugas", dueAt: null, status: "assigned" },
    ];

    expect(tasksForCourse(tasks, "if101").map((task) => task.id)).toEqual(["task-1"]);
    expect(tasksForCourse(tasks, "missing")).toEqual([]);
  });
});
