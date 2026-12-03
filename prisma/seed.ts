import { loadEnvConfig } from "@next/env";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { tasks } from "../src/lib/fixtures";
import { serverEnvSchema } from "../src/server/env-schema";

loadEnvConfig(process.cwd());

const env = serverEnvSchema.parse(process.env);
if (env.CAMPUSOS_DEMO_MODE || !env.DATABASE_URL) {
  throw new Error("Set CAMPUSOS_DEMO_MODE=false and DATABASE_URL before seeding task records.");
}
if (!env.CAMPUSOS_SEED_USER_ID) {
  throw new Error("Set CAMPUSOS_SEED_USER_ID to an existing student account before seeding task records.");
}

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: env.DATABASE_URL, max: 2 }) });
const statuses = { assigned: "ASSIGNED", "not-submitted": "NOT_SUBMITTED", done: "DONE" } as const;

async function main() {
  const owner = await prisma.user.findUnique({ where: { id: env.CAMPUSOS_SEED_USER_ID }, select: { id: true, role: true } });
  if (!owner || owner.role !== "student") {
    throw new Error("CAMPUSOS_SEED_USER_ID must identify an existing student account.");
  }

  for (const task of tasks) {
    const values = {
      ownerId: owner.id,
      courseId: task.courseId,
      title: task.title,
      instructions: task.instructions,
      category: task.category,
      points: task.points ?? null,
      postedAt: task.postedAt,
      dueAt: task.dueAt,
      status: statuses[task.status],
      allowLate: task.allowLate,
      source: task.source,
    };
    await prisma.task.upsert({
      where: { id: `seed-${task.id}` },
      update: values,
      create: { id: `seed-${task.id}`, ...values },
    });
  }

  console.info(`Seeded ${tasks.length} fictional tasks for the configured student account.`);
}

main()
  .catch((error: unknown) => { console.error(error); process.exitCode = 1; })
  .finally(async () => { await prisma.$disconnect(); });
