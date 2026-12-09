import { describe, expect, it, vi } from "vitest";
import { createImportControllers } from "./import-controllers";

function make(role: "admin" | "lecturer" = "admin") {
  const repository = {
    findSemesters: vi.fn().mockResolvedValue(new Map()), findLecturers: vi.fn(), findStudents: vi.fn().mockResolvedValue(new Map([["2211010123", "s1"]])),
    findOfferings: vi.fn(), findEnrollments: vi.fn(), commit: vi.fn().mockResolvedValue({ created: 1, updated: 0 }),
  };
  const getActor = vi.fn().mockResolvedValue({ id: "a1", role });
  return { controllers: createImportControllers({ getActor, assertMutationOrigin: vi.fn() }, { repository: repository as never, audit: vi.fn().mockResolvedValue(undefined) }), repository };
}
const csv = (text: string, url = "http://local/x") => new Request(url, { method: "POST", headers: { "Content-Type": "text/csv" }, body: text });
const FINANCE = "npm,description,amount_idr\n2211010123,UKT,100\n";

describe("import controllers", () => {
  it("defaults to a dry run and only commits when dryRun=false", async () => {
    const { controllers, repository } = make();
    expect((await (await controllers.run(csv(FINANCE), { type: "finance" })).json()).data).toMatchObject({ dryRun: true, committed: false });
    expect(repository.commit).toHaveBeenLastCalledWith(expect.anything(), true);
    expect((await (await controllers.run(csv(FINANCE, "http://local/x?dryRun=false"), { type: "finance" })).json()).data).toMatchObject({ committed: true });
    expect(repository.commit).toHaveBeenLastCalledWith(expect.anything(), false);
    expect((await controllers.run(csv(FINANCE, "http://local/x?dryRun=maybe"), { type: "finance" })).status).toBe(400);
  });

  it("rejects unknown types, oversized bodies and non-admins", async () => {
    const { controllers } = make();
    expect((await controllers.run(csv(FINANCE), { type: "users" })).status).toBe(400);
    const big = new Request("http://local/x", { method: "POST", headers: { "Content-Length": String(5 * 1024 * 1024) }, body: "x" });
    expect((await controllers.run(big, { type: "finance" })).status).toBe(413);
    const lecturer = make("lecturer");
    expect((await lecturer.controllers.run(csv(FINANCE), { type: "finance" })).status).toBe(403);
    expect((await lecturer.controllers.template(new Request("http://local/x"), { type: "finance" })).status).toBe(403);
    expect(lecturer.repository.commit).not.toHaveBeenCalled();
  });

  it("serves CSV templates as attachments", async () => {
    const response = await make().controllers.template(new Request("http://local/x"), { type: "grades" });
    expect(response.headers.get("Content-Type")).toContain("text/csv");
    expect(response.headers.get("Content-Disposition")).toContain("template-grades.csv");
    expect(await response.text()).toContain("semester_code,course_code,section,npm,score,letter,published");
  });
});
