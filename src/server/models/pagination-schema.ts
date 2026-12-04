import type { RefinementCtx } from "zod";
import { z } from "zod";

export const MAX_LIST_LIMIT = 100;
export const MAX_LIST_OFFSET = 10_000;

export const paginationShape = {
  page: z.coerce.number().int().min(1).max(MAX_LIST_OFFSET + 1).default(1),
  limit: z.coerce.number().int().min(1).max(MAX_LIST_LIMIT).default(20),
};

export function validatePaginationBounds(query: { page: number; limit: number }, context: RefinementCtx) {
  if ((query.page - 1) * query.limit > MAX_LIST_OFFSET) {
    context.addIssue({
      code: "custom",
      path: ["page"],
      message: `The requested offset cannot exceed ${MAX_LIST_OFFSET} records.`,
    });
  }
}
