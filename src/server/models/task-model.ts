import "server-only";
import type { TaskStatus } from "../../generated/prisma/client";
import { getPrisma } from "../db/prisma";
import type { TaskListQuery, TaskStatusDto } from "./task-schema";

const dbStatus: Record<TaskStatusDto, TaskStatus> = {
  assigned: "ASSIGNED",
  "not-submitted": "NOT_SUBMITTED",
  done: "DONE",
};

const apiStatus: Record<TaskStatus, TaskStatusDto> = {
  ASSIGNED: "assigned",
  NOT_SUBMITTED: "not-submitted",
  DONE: "done",
};

export interface TaskDto {
  id: string;
  courseId: string;
  title: string;
  instructions: string;
  category: string;
  points: number | null;
  postedAt: string;
  dueAt: string | null;
  status: TaskStatusDto;
  allowLate: boolean;
  source: string;
}

export interface OwnedTaskPage {
  items: TaskDto[];
  total: number;
}

function toDto(task: {
  id: string;
  courseId: string;
  title: string;
  instructions: string;
  category: string;
  points: number | null;
  postedAt: Date;
  dueAt: Date | null;
  status: TaskStatus;
  allowLate: boolean;
  source: string;
}): TaskDto {
  return {
    id: task.id,
    courseId: task.courseId,
    title: task.title,
    instructions: task.instructions,
    category: task.category,
    points: task.points,
    postedAt: task.postedAt.toISOString(),
    dueAt: task.dueAt?.toISOString() ?? null,
    status: apiStatus[task.status],
    allowLate: task.allowLate,
    source: task.source,
  };
}

export async function listOwnedTasks(ownerId: string, query: TaskListQuery): Promise<OwnedTaskPage> {
  const prisma = getPrisma();
  const where = {
    ownerId,
    ...(query.status ? { status: dbStatus[query.status] } : {}),
    ...(query.dueFrom || query.dueTo ? { dueAt: {
      ...(query.dueFrom ? { gte: query.dueFrom } : {}),
      ...(query.dueTo ? { lt: query.dueTo } : {}),
    } } : {}),
  };
  const [rows, total] = await prisma.$transaction([
    prisma.task.findMany({
      where,
      orderBy: [{ dueAt: "asc" }, { id: "asc" }],
      skip: (query.page - 1) * query.limit,
      take: query.limit,
    }),
    prisma.task.count({ where }),
  ]);

  return { items: rows.map(toDto), total };
}

export async function findOwnedTask(ownerId: string, id: string): Promise<TaskDto | null> {
  const task = await getPrisma().task.findFirst({ where: { id, ownerId } });
  return task ? toDto(task) : null;
}
