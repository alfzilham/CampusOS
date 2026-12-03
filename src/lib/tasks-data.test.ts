import { describe, expect, it } from "vitest";
import { toStoredTask, type ApiTaskRecord } from "./tasks-data";

const apiTask: ApiTaskRecord = {
  id: "task-1",
  courseId: "course-1",
  title: "Tugas contoh server",
  instructions: "Baca instruksi ini.",
  category: "Tugas",
  points: null,
  postedAt: "2026-12-01T02:00:00.000Z",
  dueAt: "2026-12-06T16:59:00.000Z",
  status: "assigned",
  allowLate: false,
  source: "Classroom",
};

describe("toStoredTask", () => {
  it("converts API dates and leaves demo-only data empty", () => {
    const task = toStoredTask(apiTask);

    expect(task.postedAt).toEqual(new Date(apiTask.postedAt));
    expect(task.dueAt).toEqual(new Date(apiTask.dueAt!));
    expect(task.points).toBeUndefined();
    expect(task.attachments).toEqual([]);
    expect(task.classComments).toEqual([]);
    expect(task.privateComments).toEqual([]);
    expect(task.work).toEqual([]);
  });

  it("preserves tasks without a due date", () => {
    expect(toStoredTask({ ...apiTask, dueAt: null }).dueAt).toBeNull();
  });
});
