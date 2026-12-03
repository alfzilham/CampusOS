import { describe, expect, it, vi } from "vitest";
import { createAcademicModuleControllers } from "./academic-module-controller";
import type { AcademicModuleRepository } from "../services/academic-module-service";

const actor = { id: "student-1", role: "student" };
const moduleItem = { slug: "krs", title: "KRS", description: "Kartu Rencana Studi semester berjalan.", icon: "ClipboardList" as const };

async function body(response: Response) {
  return response.json() as Promise<{ data?: unknown; meta?: { pagination?: { total?: number } }; error?: { code: string } }>;
}

describe("academic module controllers", () => {
  it("returns the authenticated module page and its OAuth scope", async () => {
    const repository: AcademicModuleRepository = {
      listModules: vi.fn().mockResolvedValue({ items: [moduleItem], total: 8 }),
      findModule: vi.fn(),
    };
    const getActor = vi.fn().mockResolvedValue(actor);
    const controllers = createAcademicModuleControllers({ getActor, repository });

    const response = await controllers.list(new Request("http://local/api/v1/academic/modules?page=2&limit=5"));
    const result = await body(response);

    expect(response.status).toBe(200);
    expect(result.data).toEqual([moduleItem]);
    expect(result.meta?.pagination).toMatchObject({ page: 2, limit: 5, total: 8, totalPages: 2 });
    expect(getActor).toHaveBeenCalledWith(expect.any(Request), ["academic:read"]);
    expect(repository.listModules).toHaveBeenCalledWith(5, 5);
  });

  it("rejects invalid pagination and unknown module slugs", async () => {
    const repository: AcademicModuleRepository = {
      listModules: vi.fn(),
      findModule: vi.fn(),
    };
    const controllers = createAcademicModuleControllers({ getActor: vi.fn().mockResolvedValue(actor), repository });

    const listResponse = await controllers.list(new Request("http://local/api/v1/academic/modules?limit=0"));
    expect(listResponse.status).toBe(400);
    expect((await body(listResponse)).error?.code).toBe("INVALID_REQUEST");

    const detailResponse = await controllers.get(new Request("http://local/api/v1/academic/modules/nope"), "nope");
    expect(detailResponse.status).toBe(404);
    expect(repository.listModules).not.toHaveBeenCalled();
    expect(repository.findModule).not.toHaveBeenCalled();
  });
});
