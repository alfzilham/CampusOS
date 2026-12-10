import nextEnv from "@next/env";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { serverEnvSchema } from "../src/server/env-schema";

if (process.argv.includes("--help") || process.argv.includes("-h")) {
  console.info("Usage: tsx prisma/seed.ts [--help]\nSeeds a fictional semester, two classes with weekly meetings and an enrollment for the student selected by CAMPUSOS_SEED_USER_ID. Requires CAMPUSOS_ALLOW_SEED=true and a non-production environment.");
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
if (!env.DATABASE_URL) {
  throw new Error("Set DATABASE_URL before seeding.");
}
if (!env.CAMPUSOS_SEED_USER_ID) {
  throw new Error("Set CAMPUSOS_SEED_USER_ID to an existing student account before seeding.");
}

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: env.DATABASE_URL, max: 2 }) });

// Fictional data for local and staging environments only.
const SEMESTER = { id: "seed-sem", code: "SEED-2026-1", label: "2026/2027 Ganjil (contoh)" };
const CLASSES = [
  { id: "seed-if101", code: "SEED101", title: "Algoritma dan Pemrograman (contoh)", sks: 3, joinCode: "SEEDIF101", meetings: [{ weekday: 1, startMinute: 480, endMinute: 580, room: "A2.1", kind: "KULIAH" as const }, { weekday: 3, startMinute: 780, endMinute: 880, room: "Lab 2", kind: "PRAKTIKUM" as const }] },
  { id: "seed-if203", code: "SEED203", title: "Logika Digital (contoh)", sks: 3, joinCode: "SEEDIF203", meetings: [{ weekday: 2, startMinute: 600, endMinute: 700, room: "B1.4", kind: "KULIAH" as const }] },
];

async function main() {
  const owner = await prisma.user.findUnique({ where: { id: env.CAMPUSOS_SEED_USER_ID }, select: { id: true, role: true } });
  if (!owner || owner.role !== "student") {
    throw new Error("CAMPUSOS_SEED_USER_ID must identify an existing student account.");
  }
  const now = Date.now();
  const day = 86_400_000;
  await prisma.semester.upsert({
    where: { id: SEMESTER.id },
    create: { ...SEMESTER, startsOn: new Date(now - 30 * day), endsOn: new Date(now + 90 * day), krsOpensAt: new Date(now - 7 * day), krsClosesAt: new Date(now + 14 * day), active: false },
    update: {},
  });
  for (const c of CLASSES) {
    await prisma.classOffering.upsert({
      where: { id: c.id },
      create: { id: c.id, semesterId: SEMESTER.id, code: c.code, title: c.title, section: "A", sks: c.sks, joinCode: c.joinCode, capacity: 40 },
      update: {},
    });
    await prisma.classMeeting.deleteMany({ where: { offeringId: c.id } });
    await prisma.classMeeting.createMany({ data: c.meetings.map((m, i) => ({ id: `${c.id}-m${i}`, offeringId: c.id, ...m })) });
    await prisma.enrollment.upsert({
      where: { offeringId_studentId: { offeringId: c.id, studentId: owner.id } },
      create: { id: `${c.id}-${owner.id}`.slice(0, 64), offeringId: c.id, studentId: owner.id },
      update: { status: "ENROLLED", droppedAt: null },
    });
  }
  console.info(`Seeded ${CLASSES.length} fictional classes for the selected student.`);
}

main()
  .catch(() => {
    console.error("Seeding failed. Check the database connection and the selected student.");
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
