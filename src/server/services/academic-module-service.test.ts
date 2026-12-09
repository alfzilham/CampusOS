import { describe, expect, it, vi } from "vitest";
import { getAcademicModuleForActor, listAcademicModulesForActor } from "./academic-module-service";
import type { AcademicModuleRepository } from "./academic-module-service";

const student = { id: "student-1", role: "student" };
const moduleItem = { slug: "krs", title: "KRS", description: "Kartu Rencana Studi semester berjalan.", icon: "ClipboardList" as const };

describe("academic module service", () => {
  it("lists catalog pages for students and assistants", async () => {
    const repository: AcademicModuleRepository = {
      listModules: vi.fn().mockResolvedValue({ items: [moduleItem], total: 8 }),
      findModule: vi.fn(),
    };

    await expect(listAcademicModulesForActor({ id: "assistant-1", role: "assistant" }, { page: 2, limit: 5 }, repository))
      .resolves.toEqual({ items: [moduleItem], total: 8 });
    expect(repository.listModules).toHaveBeenCalledWith(5, 5);
  });

  it("rejects roles outside student and assistant", async () => {
    const repository: AcademicModuleRepository = {
      listModules: vi.fn(),
      findModule: vi.fn(),
    };

    await expect(listAcademicModulesForActor({ id: "ghost-1", role: "ghost" as never }, { page: 1, limit: 20 }, repository))
      .rejects.toMatchObject({ code: "FORBIDDEN", status: 403 });
    expect(repository.listModules).not.toHaveBeenCalled();
  });

  it("returns an existing module and hides unknown slugs as not found", async () => {
    const repository: AcademicModuleRepository = {
      listModules: vi.fn(),
      findModule: vi.fn().mockResolvedValueOnce(moduleItem).mockResolvedValueOnce(null),
    };

    await expect(getAcademicModuleForActor(student, "krs", repository)).resolves.toEqual(moduleItem);
    await expect(getAcademicModuleForActor(student, "unknown", repository))
      .rejects.toMatchObject({ code: "NOT_FOUND", status: 404 });
  });
});
