import { describe, expect, it, vi } from "vitest";
import { createRecordsControllers } from "./records-controllers";

function make(role: "student" | "admin" = "student") {
  const repository = {
    listPublishedGrades: vi.fn().mockResolvedValue([]),
    findCard: vi.fn().mockResolvedValue({ name: "B", profile: { npm: "123456", studyProgram: "IF", cohort: 2022 }, activeSemester: null, enrolledNow: false }),
    listFinance: vi.fn().mockResolvedValue({ items: [{ id: "f1", description: "UKT", amountIdr: 100, status: "billed", dueOn: null, paidOn: null, reference: null, createdAt: "x" }], total: 41 }),
    sumOutstanding: vi.fn().mockResolvedValue(100),
  };
  const getActor = vi.fn().mockResolvedValue({ id: "s1", role });
  return { controllers: createRecordsControllers({ getActor, assertMutationOrigin: vi.fn() }, repository), repository, getActor };
}

describe("records controllers", () => {
  it("requires academic:read and scopes every query to the caller", async () => {
    const { controllers, repository, getActor } = make();
    expect((await controllers.grades(new Request("http://local/x"))).status).toBe(200);
    expect(getActor).toHaveBeenCalledWith(expect.any(Request), ["academic:read"]);
    expect(repository.listPublishedGrades).toHaveBeenCalledWith("s1", null);
    expect((await controllers.studentCard(new Request("http://local/x"))).status).toBe(200);
    expect(repository.findCard).toHaveBeenCalledWith("s1");
  });

  it("paginates finance records and validates the status filter", async () => {
    const { controllers } = make();
    const body = await (await controllers.finance(new Request("http://local/x?limit=20&status=billed"))).json();
    expect(body.meta.pagination).toEqual({ page: 1, limit: 20, total: 41, totalPages: 3 });
    expect(body.data).toMatchObject({ outstandingIdr: 100 });
    expect((await controllers.finance(new Request("http://local/x?status=weird"))).status).toBe(400);
  });

  it("denies staff accounts", async () => {
    const { controllers, repository } = make("admin");
    expect((await controllers.grades(new Request("http://local/x"))).status).toBe(403);
    expect((await controllers.finance(new Request("http://local/x"))).status).toBe(403);
    expect(repository.listFinance).not.toHaveBeenCalled();
  });
});
