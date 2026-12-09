import "server-only";
import { randomUUID } from "node:crypto";
import { getPrisma } from "../db/prisma";
import type { AssistantDto, AssistedOfferingDto } from "./lab-schema";
import type { LabRepository } from "../services/lab-service";

const userSelect = { id: true, name: true, studentProfile: { select: { npm: true } } } as const;

export const labRepository: LabRepository = {
  async findOfferingOwner(offeringId) {
    return getPrisma().classOffering.findUnique({ where: { id: offeringId }, select: { id: true, lecturerId: true } });
  },
  async listAssistants(offeringId) {
    const rows = await getPrisma().labAssignment.findMany({ where: { offeringId }, orderBy: { createdAt: "asc" }, select: { createdAt: true, assistant: { select: userSelect } } });
    return rows.map((r): AssistantDto => ({ id: r.assistant.id, name: r.assistant.name, npm: r.assistant.studentProfile?.npm ?? null, assignedAt: r.createdAt.toISOString() }));
  },
  async findAssistantByNpm(npm) {
    const row = await getPrisma().studentProfile.findUnique({ where: { npm }, select: { userId: true, user: { select: { role: true, disabledAt: true } } } });
    return row && row.user.role === "assistant" && !row.user.disabledAt ? row.userId : null;
  },
  async assign(offeringId, assistantId, createdById) {
    try {
      const row = await getPrisma().labAssignment.create({ data: { id: randomUUID(), offeringId, assistantId, createdById }, select: { createdAt: true, assistant: { select: userSelect } } });
      return { id: row.assistant.id, name: row.assistant.name, npm: row.assistant.studentProfile?.npm ?? null, assignedAt: row.createdAt.toISOString() };
    } catch (error) {
      if (typeof error === "object" && error !== null && "code" in error && error.code === "P2002") return null;
      throw error;
    }
  },
  async unassign(offeringId, assistantId) {
    return (await getPrisma().labAssignment.deleteMany({ where: { offeringId, assistantId } })).count === 1;
  },
  async listAssisted(assistantId) {
    const rows = await getPrisma().labAssignment.findMany({
      where: { assistantId, offering: { archived: false } },
      select: { offering: { select: { id: true, code: true, title: true, section: true, room: true, semester: { select: { label: true } }, meetings: { orderBy: [{ weekday: "asc" }, { startMinute: "asc" }], select: { weekday: true, startMinute: true, endMinute: true, room: true, kind: true } }, _count: { select: { enrollments: { where: { status: "ENROLLED" } } } } } } },
    });
    return rows.map(({ offering: o }): AssistedOfferingDto => ({
      id: o.id, code: o.code, title: o.title, section: o.section, semesterLabel: o.semester.label, room: o.room, enrolledCount: o._count.enrollments,
      meetings: o.meetings.map((m) => ({ weekday: m.weekday, startMinute: m.startMinute, endMinute: m.endMinute, room: m.room, kind: m.kind === "PRAKTIKUM" ? "praktikum" : "kuliah" })),
    }));
  },
};
