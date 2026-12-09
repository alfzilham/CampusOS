import { CsvError, parseCsv, rowToObject } from "../csv/parse-csv";
import { COLUMNS, IMPORT_TYPES, letterForScore, LETTER_POINTS, MAX_IMPORT_BYTES, MAX_IMPORT_ROWS, rowSchemas, type ImportResultDto, type ImportType } from "../models/import-schema";
import { requirePermission, type AppRole } from "../rbac";
import { AppError } from "./app-error";
import type { AuditEventInput } from "./audit-service";

export interface ImportActor { id: string; role: AppRole }

export type Meeting = { weekday: number; startMinute: number; endMinute: number; room: string | null; kind: "KULIAH" | "PRAKTIKUM" };

export type ImportPlan =
  | { type: "semesters"; items: { row: number; code: string; label: string; startsOn: string; endsOn: string; krsOpensAt: string; krsClosesAt: string; active: boolean }[] }
  | { type: "offerings"; items: { row: number; semesterId: string; code: string; title: string; section: string; sks: number; lecturerId: string | null; room: string | null; capacity: number | null; meetings: Meeting[] | null }[] }
  | { type: "enrollments"; items: { row: number; offeringId: string; studentId: string }[] }
  | { type: "finance"; items: { row: number; studentId: string; description: string; amountIdr: number; status: "BILLED" | "PAID" | "OVERDUE" | "WAIVED"; dueOn: string | null; paidOn: string | null; reference: string | null }[] }
  | { type: "grades"; items: { row: number; enrollmentKey: { offeringId: string; studentId: string }; score: number | null; letter: string | null; points: number | null; published: boolean }[] };

/** Thrown by the repository to point at the row that made the commit impossible. */
export class ImportRowError extends Error {
  constructor(readonly row: number, message: string) {
    super(message);
    this.name = "ImportRowError";
  }
}

export interface ImportRepository {
  findSemesters(codes: string[]): Promise<Map<string, string>>;
  findLecturers(emails: string[]): Promise<Map<string, string>>;
  findStudents(npms: string[]): Promise<Map<string, string>>;
  findOfferings(keys: { semesterId: string; code: string; section: string }[]): Promise<Map<string, string>>;
  /** Pairs "offeringId|studentId" that are currently enrolled. */
  findEnrollments(pairs: { offeringId: string; studentId: string }[]): Promise<Set<string>>;
  /** Applies the plan in one transaction. With `dryRun` it computes the counts and rolls back. */
  commit(plan: ImportPlan, dryRun: boolean): Promise<{ created: number; updated: number }>;
}

export interface ImportDependencies { repository: ImportRepository; audit(event: AuditEventInput): Promise<void> }

const MAX_REPORTED_ERRORS = 50;
export const offeringKey = (semesterId: string, code: string, section: string) => `${semesterId}|${code.toUpperCase()}|${section.toUpperCase()}`;

function result(type: ImportType, dryRun: boolean, rows: number, errors: { row: number; message: string }[], counts = { created: 0, updated: 0 }, committed = false): ImportResultDto {
  return { type, dryRun, committed, rows, created: counts.created, updated: counts.updated, errorCount: errors.length, errors: errors.slice(0, MAX_REPORTED_ERRORS) };
}

function issueText(error: { issues: { path: PropertyKey[]; message: string }[] }) {
  const issue = error.issues[0];
  const field = issue.path.length ? String(issue.path[0]) : "";
  return field ? `${field}: ${issue.message}` : issue.message;
}

function validateHeader(type: ImportType, header: string[]) {
  const spec = COLUMNS[type];
  const allowed = new Set([...spec.required, ...spec.optional]);
  const missing = spec.required.filter((c) => !header.includes(c));
  const unknown = header.filter((c) => !allowed.has(c));
  const duplicate = header.filter((c, i) => header.indexOf(c) !== i);
  if (missing.length) throw new AppError("INVALID_REQUEST", 400, `Kolom wajib tidak ada: ${missing.join(", ")}.`);
  if (unknown.length) throw new AppError("INVALID_REQUEST", 400, `Kolom tidak dikenal: ${unknown.join(", ")}.`);
  if (duplicate.length) throw new AppError("INVALID_REQUEST", 400, `Kolom ganda: ${[...new Set(duplicate)].join(", ")}.`);
}

export async function runImport(actor: ImportActor, type: ImportType, csv: string, dryRun: boolean, deps: ImportDependencies): Promise<ImportResultDto> {
  requirePermission(actor, "import:run");
  if (!IMPORT_TYPES.includes(type)) throw new AppError("INVALID_REQUEST", 400, "Jenis impor tidak dikenal.");
  if (Buffer.byteLength(csv, "utf8") > MAX_IMPORT_BYTES) throw new AppError("PAYLOAD_TOO_LARGE", 413, "File lebih dari 2 MB.");

  let parsed;
  try { parsed = parseCsv(csv); } catch (error) {
    if (error instanceof CsvError) throw new AppError("INVALID_REQUEST", 400, error.message);
    throw error;
  }
  validateHeader(type, parsed.header);
  if (parsed.rows.length === 0) throw new AppError("INVALID_REQUEST", 400, "File tidak berisi baris data.");
  if (parsed.rows.length > MAX_IMPORT_ROWS) throw new AppError("INVALID_REQUEST", 400, `Maksimal ${MAX_IMPORT_ROWS} baris per impor.`);

  const errors: { row: number; message: string }[] = [];
  const valid: { row: number; value: any }[] = []; // eslint-disable-line @typescript-eslint/no-explicit-any
  for (const row of parsed.rows) {
    try {
      const outcome = rowSchemas[type].safeParse(rowToObject(parsed.header, row));
      if (outcome.success) valid.push({ row: row.line, value: outcome.data });
      else errors.push({ row: row.line, message: issueText(outcome.error) });
    } catch (error) {
      if (error instanceof CsvError) errors.push({ row: row.line, message: error.message.replace(/^Baris \d+: /, "") });
      else throw error;
    }
  }
  if (errors.length) return result(type, dryRun, parsed.rows.length, errors);

  const plan = await buildPlan(type, valid, errors, deps.repository);
  if (errors.length || !plan) return result(type, dryRun, parsed.rows.length, errors);

  try {
    const counts = await deps.repository.commit(plan, dryRun);
    if (!dryRun) await deps.audit({ actor, action: "import.completed", targetType: "import", targetId: type, metadata: { type, rows: parsed.rows.length, ...counts } });
    return result(type, dryRun, parsed.rows.length, [], counts, !dryRun);
  } catch (error) {
    if (error instanceof ImportRowError) return result(type, dryRun, parsed.rows.length, [{ row: error.row, message: error.message }]);
    throw error;
  }
}

async function buildPlan(type: ImportType, rows: { row: number; value: any }[], errors: { row: number; message: string }[], repo: ImportRepository): Promise<ImportPlan | null> { // eslint-disable-line @typescript-eslint/no-explicit-any
  const duplicates = (keyOf: (v: any) => string, label: string) => { // eslint-disable-line @typescript-eslint/no-explicit-any
    const seen = new Map<string, number>();
    for (const r of rows) {
      const key = keyOf(r.value);
      if (seen.has(key)) errors.push({ row: r.row, message: `${label} sama dengan baris ${seen.get(key)}` });
      else seen.set(key, r.row);
    }
  };

  if (type === "semesters") {
    duplicates((v) => v.code.toLowerCase(), "kode semester");
    return { type, items: rows.map(({ row, value: v }) => ({ row, code: v.code, label: v.label, startsOn: v.starts_on, endsOn: v.ends_on, krsOpensAt: v.krs_opens_at, krsClosesAt: v.krs_closes_at, active: v.active })) };
  }

  const semesters = await repo.findSemesters([...new Set(rows.map((r) => r.value.semester_code ?? ""))].filter(Boolean));
  if (type === "offerings") {
    duplicates((v) => `${v.semester_code}|${v.course_code}|${v.section}`.toUpperCase(), "kelas");
    const lecturers = await repo.findLecturers([...new Set(rows.map((r) => r.value.lecturer_email).filter(Boolean))]);
    const items = [];
    for (const { row, value: v } of rows) {
      const semesterId = semesters.get(v.semester_code);
      if (!semesterId) { errors.push({ row, message: `semester_code: semester "${v.semester_code}" belum ada (impor semester lebih dulu)` }); continue; }
      const lecturerId = v.lecturer_email ? lecturers.get(v.lecturer_email) : null;
      if (v.lecturer_email && !lecturerId) { errors.push({ row, message: `lecturer_email: tidak ada akun dosen dengan email ${v.lecturer_email}` }); continue; }
      items.push({ row, semesterId, code: v.course_code, title: v.title, section: v.section, sks: v.sks, lecturerId: lecturerId ?? null, room: v.room ?? null, capacity: v.capacity ?? null, meetings: v.meetings ?? null });
    }
    return { type, items };
  }

  const students = await repo.findStudents([...new Set(rows.map((r) => r.value.npm))]);
  if (type === "finance") {
    const items = [];
    for (const { row, value: v } of rows) {
      const studentId = students.get(v.npm);
      if (!studentId) { errors.push({ row, message: `npm: mahasiswa ${v.npm} belum mengisi profil atau tidak ditemukan` }); continue; }
      items.push({ row, studentId, description: v.description, amountIdr: v.amount_idr, status: v.status.toUpperCase(), dueOn: v.due_on ?? null, paidOn: v.paid_on ?? null, reference: v.reference ?? null });
    }
    return { type, items } as ImportPlan;
  }

  // enrollments and grades address an existing class and student
  const offeringKeys = rows.flatMap((r) => { const semesterId = semesters.get(r.value.semester_code); return semesterId ? [{ semesterId, code: r.value.course_code, section: r.value.section }] : []; });
  const offerings = await repo.findOfferings(offeringKeys);
  duplicates((v) => `${v.semester_code}|${v.course_code}|${v.section}|${v.npm}`.toUpperCase(), type === "grades" ? "nilai" : "pendaftaran");
  const resolved = [];
  for (const { row, value: v } of rows) {
    const semesterId = semesters.get(v.semester_code);
    if (!semesterId) { errors.push({ row, message: `semester_code: semester "${v.semester_code}" tidak ditemukan` }); continue; }
    const offeringId = offerings.get(offeringKey(semesterId, v.course_code, v.section));
    if (!offeringId) { errors.push({ row, message: `kelas ${v.course_code} (${v.section}) belum ada di semester ${v.semester_code}` }); continue; }
    const studentId = students.get(v.npm);
    if (!studentId) { errors.push({ row, message: `npm: mahasiswa ${v.npm} belum mengisi profil atau tidak ditemukan` }); continue; }
    resolved.push({ row, offeringId, studentId, v });
  }
  if (type === "enrollments") return { type, items: resolved.map(({ row, offeringId, studentId }) => ({ row, offeringId, studentId })) };

  const enrolled = await repo.findEnrollments(resolved.map((r) => ({ offeringId: r.offeringId, studentId: r.studentId })));
  const items = [];
  for (const { row, offeringId, studentId, v } of resolved) {
    if (!enrolled.has(`${offeringId}|${studentId}`)) { errors.push({ row, message: `mahasiswa ${v.npm} tidak terdaftar di kelas ${v.course_code} (${v.section})` }); continue; }
    const letter: string = v.letter ?? letterForScore(v.score);
    items.push({ row, enrollmentKey: { offeringId, studentId }, score: v.score ?? null, letter, points: LETTER_POINTS[letter] ?? null, published: v.published });
  }
  return { type: "grades", items };
}
