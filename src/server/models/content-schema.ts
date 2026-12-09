import { z } from "zod";
import { paginationShape, validatePaginationBounds } from "./pagination-schema";

export const NEWS_CATEGORIES = ["kampus", "akademik", "kemahasiswaan", "beasiswa", "lainnya"] as const;
export type NewsCategory = (typeof NEWS_CATEGORIES)[number];
const id = z.string().min(1).max(100);
export const contentIdSchema = id;

export const newsListQuerySchema = z.object({
  ...paginationShape,
  category: z.enum(NEWS_CATEGORIES).optional(),
  q: z.string().trim().max(100).optional(),
}).superRefine(validatePaginationBounds);
export type NewsListQuery = z.infer<typeof newsListQuerySchema>;

export const adminNewsQuerySchema = z.object({
  ...paginationShape,
  status: z.enum(["draft", "published"]).optional(),
}).superRefine(validatePaginationBounds);
export type AdminNewsQuery = z.infer<typeof adminNewsQuerySchema>;

export const newsCreateSchema = z.object({
  title: z.string().trim().min(5).max(150),
  summary: z.string().trim().min(10).max(300),
  body: z.string().trim().min(20).max(20000),
  category: z.enum(NEWS_CATEGORIES),
}).strict();
export type NewsCreate = z.infer<typeof newsCreateSchema>;

export const newsPatchSchema = newsCreateSchema.partial().strict().refine((b) => Object.keys(b).length > 0, "At least one field is required");
export type NewsPatch = z.infer<typeof newsPatchSchema>;

export const REPORT_TARGETS = ["news", "user", "message", "media"] as const;
export const REPORT_REASONS = ["spam", "abuse", "inappropriate", "misinformation", "other"] as const;

export const reportCreateSchema = z.object({
  targetType: z.enum(REPORT_TARGETS),
  targetId: id,
  reason: z.enum(REPORT_REASONS),
  details: z.string().trim().max(1000).optional(),
}).strict();
export type ReportCreate = z.infer<typeof reportCreateSchema>;

export const reportQuerySchema = z.object({
  ...paginationShape,
  status: z.enum(["open", "resolved", "dismissed"]).optional(),
}).superRefine(validatePaginationBounds);
export type ReportQuery = z.infer<typeof reportQuerySchema>;

export const reportResolveSchema = z.object({
  action: z.enum(["dismiss", "resolve", "takedown"]),
  note: z.string().trim().max(1000).optional(),
}).strict();
export type ReportResolve = z.infer<typeof reportResolveSchema>;

export interface NewsSummaryDto { id: string; slug: string; title: string; summary: string; category: NewsCategory; publishedAt: string | null }
export interface NewsDto extends NewsSummaryDto { body: string }
export interface AdminNewsDto extends NewsDto { status: "draft" | "published"; updatedAt: string }
export interface ReportDto {
  id: string; targetType: string; targetId: string; reason: string; details: string | null; status: "open" | "resolved" | "dismissed";
  createdAt: string; resolvedAt: string | null; resolutionNote: string | null; reporter: { id: string; name: string }; targetLabel: string | null;
}
