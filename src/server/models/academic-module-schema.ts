import { z } from "zod";
import { paginationShape, validatePaginationBounds } from "./pagination-schema";

export const academicModuleSlugSchema = z.enum([
  "presensi-qr",
  "kartu-mahasiswa",
  "keuangan",
  "krs",
  "khs",
  "tugas-akhir",
  "konsultasi",
  "kalender-akademik",
]);

export const academicModuleIconSchema = z.enum([
  "QrCode",
  "IdCard",
  "Wallet",
  "ClipboardList",
  "FileText",
  "GraduationCap",
  "MessagesSquare",
  "CalendarRange",
]);

export const academicModuleSchema = z.object({
  slug: academicModuleSlugSchema,
  title: z.string().min(1).max(100),
  description: z.string().min(1).max(240),
  icon: academicModuleIconSchema,
});

export const academicModuleListQuerySchema = z.object(paginationShape).superRefine(validatePaginationBounds);

export type AcademicModuleDto = z.infer<typeof academicModuleSchema>;
export type AcademicModuleListQuery = z.infer<typeof academicModuleListQuerySchema>;
