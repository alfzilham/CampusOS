import { z } from "zod";
import { paginationShape, validatePaginationBounds } from "./pagination-schema";

export const classListQuerySchema = z.object({
  ...paginationShape,
  termId: z.string().trim().min(1).max(64).optional(),
  archived: z.enum(["true", "false"]).default("false").transform((value) => value === "true"),
  q: z.string().trim().max(100).default(""),
}).superRefine(validatePaginationBounds);

export const classIdSchema = z.string().min(1).max(64);

export type ClassListQuery = z.infer<typeof classListQuerySchema>;
