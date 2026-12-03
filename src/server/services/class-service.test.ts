import { describe, expect, it, vi } from "vitest";
import { getClassForActor, listClassesForActor } from "./class-service";
import type { ClassRepository } from "./class-service";
import type { ClassDto } from "../models/class-model";

const classItem: ClassDto = {
  id: "course-row-1",
  courseId: "if101",
  termId: "2026-1",
  termLabel: "2026/2027 Ganjil",
  code: "IF101",
  title: "Pemrograman Dasar",
  section: "A",
  sks: 3,
  archived: false,
  source: "seed",
  events: [],
};

describe("class service", () => {
  it("lists only the authenticated assistant's owned classes", async () => {
    const repository: ClassRepository = {
      listOwnedClasses: vi.fn().mockResolvedValue({ items: [classItem], total: 1 }),
      findOwnedClass: vi.fn(),
    };
    const query = { page: 1, limit: 20, archived: false, q: "" };

    await expect(listClassesForActor({ id: "assistant-1", role: "assistant" }, query, repository))
      .resolves.toEqual({ items: [classItem], total: 1 });
    expect(repository.listOwnedClasses).toHaveBeenCalledWith("assistant-1", query);
  });

  it("hides a missing or another owner's class behind the same 404", async () => {
    const repository: ClassRepository = {
      listOwnedClasses: vi.fn(),
      findOwnedClass: vi.fn().mockResolvedValue(null),
    };

    await expect(getClassForActor({ id: "student-1", role: "student" }, "foreign-class", repository))
      .rejects.toMatchObject({ code: "NOT_FOUND", status: 404 });
    expect(repository.findOwnedClass).toHaveBeenCalledWith("student-1", "foreign-class");
  });
});
