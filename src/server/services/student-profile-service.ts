import type { StudentProfileDto, StudentProfileInput } from "../models/student-profile-schema";
import { isAppRole, type AppRole } from "../rbac";
import { AppError } from "./app-error";

export interface StudentProfileActor { id: string; role: AppRole }

export type UpsertResult = { ok: true; profile: StudentProfileDto } | { ok: false; reason: "npm-taken" };

export interface StudentProfileRepository {
  findOwned(ownerId: string): Promise<StudentProfileDto | null>;
  upsertOwned(ownerId: string, input: StudentProfileInput): Promise<UpsertResult>;
}

/** Only students and assistants carry an NPM profile; lecturers and admins do not. */
function assertHasProfile(actor: StudentProfileActor) {
  if (!isAppRole(actor.role) || (actor.role !== "student" && actor.role !== "assistant")) {
    throw new AppError("FORBIDDEN", 403, "This account type does not have a student profile.");
  }
}

export async function getStudentProfile(actor: StudentProfileActor, repository: StudentProfileRepository) {
  assertHasProfile(actor);
  return repository.findOwned(actor.id);
}

export async function saveStudentProfile(actor: StudentProfileActor, input: StudentProfileInput, repository: StudentProfileRepository) {
  assertHasProfile(actor);
  const result = await repository.upsertOwned(actor.id, input);
  if (!result.ok) throw new AppError("CONFLICT", 409, "NPM sudah terdaftar pada akun lain.");
  return result.profile;
}
