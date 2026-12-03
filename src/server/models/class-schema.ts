import { z } from "zod";

export const classListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  termId: z.string().trim().min(1).max(64).optional(),
  archived: z.enum(["true", "false"]).default("false").transform((value) => value === "true"),
  q: z.string().trim().max(100).default(""),
});

export const classIdSchema = z.string().min(1).max(64);

export type ClassListQuery = z.infer<typeof classListQuerySchema>;
