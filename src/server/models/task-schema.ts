import { z } from "zod";
import { paginationShape, validatePaginationBounds } from "./pagination-schema";

export const taskStatusSchema = z.enum(["assigned", "not-submitted", "done"]);

export const taskListQuerySchema = z.object({
  ...paginationShape,
  status: taskStatusSchema.optional(),
  dueFrom: z.iso.datetime({ offset: true }).transform((value) => new Date(value)).optional(),
  dueTo: z.iso.datetime({ offset: true }).transform((value) => new Date(value)).optional(),
}).superRefine((query, context) => {
  validatePaginationBounds(query, context);
  if (query.dueFrom && query.dueTo && query.dueTo <= query.dueFrom) {
    context.addIssue({ code: "custom", path: ["dueTo"], message: "The due date end must be after the start date." });
  }
});

export const taskIdSchema = z.string().min(1).max(64);

export type TaskStatusDto = z.infer<typeof taskStatusSchema>;
export type TaskListQuery = z.infer<typeof taskListQuerySchema>;
