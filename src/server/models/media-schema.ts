import { z } from "zod";

export const MEDIA_PURPOSES = ["general", "message", "submission"] as const;
export type MediaPurpose = (typeof MEDIA_PURPOSES)[number];

export const mediaIdSchema = z.string().min(1).max(64);

export const mediaListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).max(1000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  purpose: z.enum(MEDIA_PURPOSES).optional(),
  q: z.string().trim().max(100).optional(),
});
export type MediaListQuery = z.infer<typeof mediaListQuerySchema>;

export const mediaPurposeSchema = z.enum(MEDIA_PURPOSES);

export interface MediaDto {
  id: string; name: string; contentType: string; size: number; purpose: MediaPurpose; createdAt: string;
}
