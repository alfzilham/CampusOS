import nextEnv from "@next/env";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { courses, events, tasks, terms } from "../src/lib/fixtures";
import { serverEnvSchema } from "../src/server/env-schema";

if (process.argv.includes("--help") || process.argv.includes("-h")) {
  console.info("Usage: tsx prisma/seed.ts [--help]\nSeeds fictional sample data for the student selected by CAMPUSOS_SEED_USER_ID. Requires CAMPUSOS_ALLOW_SEED=true and a non-production environment.");
  process.exit(0);
}

const { loadEnvConfig } = nextEnv;
loadEnvConfig(process.cwd());

const env = serverEnvSchema.parse(process.env);
if (process.env.VERCEL_ENV?.toLowerCase() === "production") {
  throw new Error("Seeding is disabled in Vercel production.");
}
if (process.env.CAMPUSOS_ALLOW_SEED !== "true") {
  throw new Error("Set CAMPUSOS_ALLOW_SEED=true explicitly before running the seed script.");
}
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

  const termIds = new Map<string, string>();
  for (const term of terms) {
    const row = await prisma.academicTerm.upsert({
      where: { ownerId_externalId: { ownerId: owner.id, externalId: term.id } },
      update: { label: term.label, active: term.active },
      create: { ownerId: owner.id, externalId: term.id, label: term.label, active: term.active },
      select: { id: true },
    });
    termIds.set(term.id, row.id);
  }

  const courseIds = new Map<string, string>();
  for (const course of courses) {
    const termId = termIds.get(course.termId);
    if (!termId) throw new Error(`No configured academic term for course ${course.id}.`);
    const row = await prisma.course.upsert({
      where: { ownerId_termId_externalId: { ownerId: owner.id, termId, externalId: course.id } },
      update: { code: course.code, title: course.title, section: course.section, sks: course.sks, archived: course.archived, source: course.source },
      create: {
        ownerId: owner.id,
        termId,
        externalId: course.id,
        code: course.code,
        title: course.title,
        section: course.section,
        sks: course.sks,
        archived: course.archived,
        source: course.source,
      },
      select: { id: true },
    });
    courseIds.set(course.id, row.id);
  }

  let scheduleCount = 0;
  for (const event of events.filter((item) => item.kind !== "tugas")) {
    const courseId = courseIds.get(event.courseId);
    if (!courseId) throw new Error(`No configured course for schedule event ${event.id}.`);
    await prisma.scheduleEvent.upsert({
      where: { courseId_externalId: { courseId, externalId: event.id } },
      update: {
        ownerId: owner.id,
        title: event.title,
        kind: event.kind === "praktikum" ? "PRAKTIKUM" : "KULIAH",
        startsAt: event.startsAt,
        endsAt: event.endsAt ?? null,
        room: event.room ?? null,
        source: event.source,
      },
      create: {
        ownerId: owner.id,
        courseId,
        externalId: event.id,
        title: event.title,
        kind: event.kind === "praktikum" ? "PRAKTIKUM" : "KULIAH",
        startsAt: event.startsAt,
        endsAt: event.endsAt ?? null,
        room: event.room ?? null,
        source: event.source,
      },
    });
    scheduleCount += 1;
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

  console.info(`Seeded ${terms.length} fictional terms, ${courses.length} courses, ${scheduleCount} schedule events, and ${tasks.length} tasks for the configured student account.`);
}

main()
  .catch((error: unknown) => { console.error(error); process.exitCode = 1; })
  .finally(async () => { await prisma.$disconnect(); });
