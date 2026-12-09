import { z } from "zod";

export const IMPORT_TYPES = ["semesters", "offerings", "enrollments", "finance", "grades"] as const;
export type ImportType = (typeof IMPORT_TYPES)[number];
export const importTypeSchema = z.enum(IMPORT_TYPES);

export const MAX_IMPORT_BYTES = 2 * 1024 * 1024;
export const MAX_IMPORT_ROWS = 2000;

const text = (min: number, max: number) => z.string().trim().min(min).max(max);
const optionalText = (max: number) => z.string().trim().max(max).optional().transform((v) => (v ? v : undefined));
const intCell = (min: number, max: number) => z.string().trim().regex(/^\d+$/, "harus angka bulat").transform(Number).pipe(z.number().int().min(min).max(max));
const optionalInt = (min: number, max: number) => z.string().trim().optional().transform((v) => (v ? v : undefined)).pipe(intCell(min, max).optional());
const bool = z.string().trim().toLowerCase().optional().transform((v) => (v === undefined || v === "" ? undefined : v)).pipe(z.enum(["true", "false"]).optional()).transform((v) => v === "true");
const date = z.iso.date();
const optionalDate = z.string().trim().optional().transform((v) => (v ? v : undefined)).pipe(date.optional());
const datetime = z.iso.datetime({ offset: true });
const code = (label: string) => z.string().trim().regex(/^[A-Za-z0-9.-]{2,20}$/, `${label} hanya huruf, angka, titik atau strip (2-20 karakter)`);
const semesterCode = z.string().trim().regex(/^[A-Za-z0-9-]{3,20}$/, "kode semester hanya huruf, angka atau strip (3-20 karakter)");
const section = z.string().trim().optional().transform((v) => (v ? v : "A")).pipe(z.string().min(1).max(10));
const npm = z.string().trim().regex(/^\d{6,20}$/, "NPM harus 6-20 angka");

const KINDS = { kuliah: "KULIAH", praktikum: "PRAKTIKUM" } as const;

/** `1 08:00-09:40 R101 kuliah; 3 10:00-12:00 Lab2 praktikum` (weekday 1-7, time range, optional room and kind). */
export function parseMeetings(value: string): { weekday: number; startMinute: number; endMinute: number; room: string | null; kind: "KULIAH" | "PRAKTIKUM" }[] {
  const result = [];
  for (const part of value.split(";").map((p) => p.trim()).filter(Boolean)) {
    const match = /^([1-7])\s+(\d{1,2}):(\d{2})-(\d{1,2}):(\d{2})(?:\s+(\S+))?(?:\s+(kuliah|praktikum))?$/i.exec(part);
    if (!match) throw new Error(`jadwal "${part}" tidak valid (contoh: 1 08:00-09:40 R101 kuliah)`);
    const start = Number(match[2]) * 60 + Number(match[3]);
    const end = Number(match[4]) * 60 + Number(match[5]);
    if (Number(match[3]) > 59 || Number(match[5]) > 59 || start >= end || end > 1440) throw new Error(`jam pada "${part}" tidak valid`);
    const roomOrKind = match[6];
    const kindWord = match[7] ?? (roomOrKind && /^(kuliah|praktikum)$/i.test(roomOrKind) ? roomOrKind : undefined);
    const room = roomOrKind && !/^(kuliah|praktikum)$/i.test(roomOrKind) ? roomOrKind : null;
    result.push({ weekday: Number(match[1]), startMinute: start, endMinute: end, room, kind: KINDS[(kindWord?.toLowerCase() ?? "kuliah") as keyof typeof KINDS] });
  }
  return result;
}

const meetings = z.string().trim().optional().transform((v, ctx) => {
  if (!v) return undefined;
  try { return parseMeetings(v); } catch (error) { ctx.addIssue({ code: "custom", message: (error as Error).message }); return z.NEVER; }
});

export const rowSchemas = {
  semesters: z.object({
    code: semesterCode, label: text(2, 100), starts_on: date, ends_on: date, krs_opens_at: datetime, krs_closes_at: datetime, active: bool,
  }).strict().refine((r) => r.ends_on >= r.starts_on, { message: "ends_on sebelum starts_on", path: ["ends_on"] }).refine((r) => new Date(r.krs_closes_at) > new Date(r.krs_opens_at), { message: "krs_closes_at harus setelah krs_opens_at", path: ["krs_closes_at"] }),
  offerings: z.object({
    semester_code: semesterCode, course_code: code("kode mata kuliah"), title: text(2, 150), section, sks: intCell(1, 12),
    lecturer_email: z.string().trim().optional().transform((v) => (v ? v.toLowerCase() : undefined)).pipe(z.email().optional()),
    room: optionalText(60), capacity: optionalInt(1, 1000), meetings,
  }).strict(),
  enrollments: z.object({ semester_code: semesterCode, course_code: code("kode mata kuliah"), section, npm }).strict(),
  finance: z.object({
    npm, description: text(2, 200), amount_idr: intCell(0, 2_000_000_000),
    status: z.string().trim().toLowerCase().optional().transform((v) => (v ? v : "billed")).pipe(z.enum(["billed", "paid", "overdue", "waived"])),
    due_on: optionalDate, paid_on: optionalDate, reference: optionalText(60),
  }).strict(),
  grades: z.object({
    semester_code: semesterCode, course_code: code("kode mata kuliah"), section, npm,
    score: z.string().trim().optional().transform((v) => (v ? v : undefined)).pipe(z.string().regex(/^\d{1,3}(\.\d{1,2})?$/, "nilai 0-100").transform(Number).pipe(z.number().min(0).max(100)).optional()),
    letter: z.string().trim().toUpperCase().optional().transform((v) => (v ? v : undefined)).pipe(z.enum(["A", "AB", "B", "BC", "C", "D", "E", "T"]).optional()),
    published: bool,
  }).strict().refine((r) => r.score !== undefined || r.letter !== undefined, { message: "isi score atau letter", path: ["score"] }),
} as const;

export const COLUMNS: Record<ImportType, { required: string[]; optional: string[] }> = {
  semesters: { required: ["code", "label", "starts_on", "ends_on", "krs_opens_at", "krs_closes_at"], optional: ["active"] },
  offerings: { required: ["semester_code", "course_code", "title", "sks"], optional: ["section", "lecturer_email", "room", "capacity", "meetings"] },
  enrollments: { required: ["semester_code", "course_code", "npm"], optional: ["section"] },
  finance: { required: ["npm", "description", "amount_idr"], optional: ["status", "due_on", "paid_on", "reference"] },
  grades: { required: ["semester_code", "course_code", "npm"], optional: ["section", "score", "letter", "published"] },
};

export const TEMPLATES: Record<ImportType, string> = {
  semesters: "code,label,starts_on,ends_on,krs_opens_at,krs_closes_at,active\n2027-1,Ganjil 2027/2028,2027-08-23,2027-12-17,2027-08-01T00:00:00+07:00,2027-08-31T23:59:00+07:00,true\n",
  offerings: 'semester_code,course_code,title,section,sks,lecturer_email,room,capacity,meetings\n2027-1,IF101,Algoritma dan Pemrograman,A,3,dosen@kampus.ac.id,R101,40,"1 08:00-09:40 R101 kuliah; 3 10:00-12:00 Lab2 praktikum"\n',
  enrollments: "semester_code,course_code,section,npm\n2027-1,IF101,A,2211010123\n",
  finance: "npm,description,amount_idr,status,due_on,paid_on,reference\n2211010123,UKT Semester Ganjil 2027,6500000,billed,2027-09-15,,UKT-2027-1-2211010123\n",
  grades: "semester_code,course_code,section,npm,score,letter,published\n2027-1,IF101,A,2211010123,88,,false\n",
};

/** 4.0 scale; scores map to letters unless a letter is given. Letters without points (T) are excluded from GPA. */
export const LETTER_SCALE: { min: number; letter: string; points: number }[] = [
  { min: 85, letter: "A", points: 4 }, { min: 80, letter: "AB", points: 3.5 }, { min: 70, letter: "B", points: 3 },
  { min: 65, letter: "BC", points: 2.5 }, { min: 55, letter: "C", points: 2 }, { min: 40, letter: "D", points: 1 }, { min: 0, letter: "E", points: 0 },
];
export const LETTER_POINTS: Record<string, number | null> = { A: 4, AB: 3.5, B: 3, BC: 2.5, C: 2, D: 1, E: 0, T: null };
export const letterForScore = (score: number) => LETTER_SCALE.find((l) => score >= l.min)!.letter;

export interface ImportResultDto {
  type: ImportType; dryRun: boolean; committed: boolean; rows: number; created: number; updated: number;
  errorCount: number; errors: { row: number; message: string }[];
}

export type ParsedRow<T extends ImportType> = z.output<(typeof rowSchemas)[T]> & { __row: number };
