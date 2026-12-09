import "server-only";
import { getPrisma } from "../db/prisma";
import type { StudentProfileDto } from "./student-profile-schema";
import type { StudentProfileRepository } from "../services/student-profile-service";

const select = { npm: true, studyProgram: true, cohort: true, updatedAt: true } as const;

function toDto(row: { npm: string; studyProgram: string; cohort: number; updatedAt: Date }): StudentProfileDto {
  return { npm: row.npm, studyProgram: row.studyProgram, cohort: row.cohort, updatedAt: row.updatedAt.toISOString() };
}

export const studentProfileRepository: StudentProfileRepository = {
  async findOwned(ownerId) {
    const row = await getPrisma().studentProfile.findUnique({ where: { userId: ownerId }, select });
    return row ? toDto(row) : null;
  },
  async upsertOwned(ownerId, input) {
    try {
      const row = await getPrisma().studentProfile.upsert({
        where: { userId: ownerId },
        create: { userId: ownerId, ...input },
        update: input,
        select,
      });
      return { ok: true, profile: toDto(row) };
    } catch (error) {
      if (typeof error === "object" && error !== null && "code" in error && error.code === "P2002") return { ok: false, reason: "npm-taken" };
      throw error;
    }
  },
};
