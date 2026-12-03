import { z } from "zod";

export const taskStatusSchema = z.enum(["assigned", "not-submitted", "done"]);

export const taskListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  status: taskStatusSchema.optional(),
});

export const taskIdSchema = z.string().min(1).max(64);

export type TaskStatusDto = z.infer<typeof taskStatusSchema>;
export type TaskListQuery = z.infer<typeof taskListQuerySchema>;
