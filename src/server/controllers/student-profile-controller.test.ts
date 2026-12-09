import { describe, expect, it, vi } from "vitest";
import { AppError } from "../services/app-error";
import { createStudentProfileControllers } from "./student-profile-controller";

const dto = { npm: "2211010123", studyProgram: "Informatika", cohort: 2022, updatedAt: "2026-12-09T00:00:00.000Z" };
const repository = () => ({ findOwned: vi.fn().mockResolvedValue(null), upsertOwned: vi.fn().mockResolvedValue({ ok: true, profile: dto }) });
const put = (body: unknown) => new Request("http://local/api/v1/me/profile", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

describe("student profile controllers", () => {
  it("returns null before onboarding and requires the read scope", async () => {
    const getActor = vi.fn().mockResolvedValue({ id: "u1", role: "student" });
    const controllers = createStudentProfileControllers({ getActor, assertMutationOrigin: vi.fn(), repository: repository() });
    const response = await controllers.get(new Request("http://local/api/v1/me/profile"));
    expect(getActor).toHaveBeenCalledWith(expect.any(Request), ["profile:read"]);
    expect((await response.json()).data).toBeNull();
  });

  it("requires authentication", async () => {
    const controllers = createStudentProfileControllers({ getActor: vi.fn().mockResolvedValue(null), assertMutationOrigin: vi.fn(), repository: repository() });
    expect((await controllers.get(new Request("http://local/x"))).status).toBe(401);
  });

  it("checks origin, validates input and saves for the authenticated owner", async () => {
    const repo = repository();
    const assertMutationOrigin = vi.fn();
    const getActor = vi.fn().mockResolvedValue({ id: "u1", role: "student" });
    const controllers = createStudentProfileControllers({ getActor, assertMutationOrigin, repository: repo });
    const ok = await controllers.put(put({ npm: "2211010123", studyProgram: "Informatika", cohort: 2022 }));
    expect(ok.status).toBe(200);
    expect(assertMutationOrigin).toHaveBeenCalled();
    expect(getActor).toHaveBeenCalledWith(expect.any(Request), ["profile:write"]);
    expect(repo.upsertOwned).toHaveBeenCalledWith("u1", { npm: "2211010123", studyProgram: "Informatika", cohort: 2022 });
    expect((await controllers.put(put({ npm: "x" }))).status).toBe(400);
  });

  it("never lets a caller write to another user via the body", async () => {
    const repo = repository();
    const controllers = createStudentProfileControllers({ getActor: vi.fn().mockResolvedValue({ id: "u1", role: "student" }), assertMutationOrigin: vi.fn(), repository: repo });
    const response = await controllers.put(put({ npm: "2211010123", studyProgram: "IF", cohort: 2022, userId: "victim" }));
    expect(response.status).toBe(400);
    expect(repo.upsertOwned).not.toHaveBeenCalled();
  });

  it("rejects cross-origin writes before reading the body", async () => {
    const repo = repository();
    const controllers = createStudentProfileControllers({
      getActor: vi.fn(),
      assertMutationOrigin: () => { throw new AppError("FORBIDDEN", 403, "Request origin is not allowed."); },
      repository: repo,
    });
    expect((await controllers.put(put({ npm: "2211010123", studyProgram: "IF", cohort: 2022 }))).status).toBe(403);
    expect(repo.upsertOwned).not.toHaveBeenCalled();
  });
});
