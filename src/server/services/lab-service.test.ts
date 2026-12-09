import { describe, expect, it, vi } from "vitest";
import * as lab from "./lab-service";

const dto = { id: "as1", name: "Sari", npm: "2211010999", assignedAt: "x" };
const lecturer = { id: "l1", role: "lecturer" as const };

function deps(over: Partial<lab.LabRepository> = {}): lab.LabDependencies & { repository: lab.LabRepository } {
  const repository: lab.LabRepository = {
    findOfferingOwner: vi.fn().mockResolvedValue({ id: "o1", lecturerId: "l1" }), listAssistants: vi.fn().mockResolvedValue([dto]),
    findAssistantByNpm: vi.fn().mockResolvedValue("as1"), assign: vi.fn().mockResolvedValue(dto), unassign: vi.fn().mockResolvedValue(true),
    listAssisted: vi.fn().mockResolvedValue([{ id: "o1", code: "IF1", title: "Lab", section: "A", semesterLabel: "G", room: null, enrolledCount: 3, meetings: [{ weekday: 3, startMinute: 600, endMinute: 700, room: "L1", kind: "praktikum" }, { weekday: 1, startMinute: 480, endMinute: 540, room: null, kind: "praktikum" }] }]),
    ...over,
  };
  return { repository, audit: vi.fn().mockResolvedValue(undefined) };
}

describe("lab assignments", () => {
  it("lets the class lecturer or an admin assign an assistant, with an audit entry", async () => {
    const d = deps();
    await expect(lab.assignAssistant(lecturer, "o1", "2211010999", d)).resolves.toBe(dto);
    expect(d.audit).toHaveBeenCalledWith(expect.objectContaining({ action: "assistant.assigned" }));
    await expect(lab.assignAssistant({ id: "a", role: "admin" }, "o1", "2211010999", deps())).resolves.toBe(dto);
  });

  it("hides other lecturers' classes and denies students and assistants", async () => {
    await expect(lab.assignAssistant({ id: "l2", role: "lecturer" }, "o1", "2211010999", deps())).rejects.toMatchObject({ status: 404 });
    for (const role of ["student", "assistant"] as const) await expect(lab.listAssistants({ id: "x", role }, "o1", deps())).rejects.toMatchObject({ status: 403 });
  });

  it("only assigns users who currently have the assistant role, once", async () => {
    await expect(lab.assignAssistant(lecturer, "o1", "1", deps({ findAssistantByNpm: vi.fn().mockResolvedValue(null) }))).rejects.toMatchObject({ status: 404 });
    await expect(lab.assignAssistant(lecturer, "o1", "2211010999", deps({ assign: vi.fn().mockResolvedValue(null) }))).rejects.toMatchObject({ status: 409 });
    await expect(lab.removeAssistant(lecturer, "o1", "x", deps({ unassign: vi.fn().mockResolvedValue(false) }))).rejects.toMatchObject({ status: 404 });
  });
});

describe("assistant views", () => {
  it("shows only the assistant's own classes and a weekday-sorted schedule", async () => {
    const d = deps();
    const schedule = await lab.assistantSchedule({ id: "as1", role: "assistant" }, d);
    expect(d.repository.listAssisted).toHaveBeenCalledWith("as1");
    expect(schedule.map((s) => s.weekday)).toEqual([1, 3]);
  });

  it("is for assistants only", async () => {
    for (const role of ["student", "lecturer", "admin"] as const) await expect(lab.listAssistedOfferings({ id: "x", role }, deps())).rejects.toMatchObject({ status: 403 });
  });
});
