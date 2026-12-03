CREATE TYPE "ScheduleKind" AS ENUM ('KULIAH', 'PRAKTIKUM');

CREATE TABLE "AcademicTerm" (
    "id" TEXT NOT NULL,
    "externalId" TEXT NOT NULL,
    "ownerId" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "AcademicTerm_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Course" (
    "id" TEXT NOT NULL,
    "externalId" TEXT NOT NULL,
    "ownerId" TEXT NOT NULL,
    "termId" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "section" TEXT NOT NULL,
    "sks" INTEGER NOT NULL,
    "archived" BOOLEAN NOT NULL DEFAULT false,
    "source" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "Course_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ScheduleEvent" (
    "id" TEXT NOT NULL,
    "externalId" TEXT NOT NULL,
    "courseId" TEXT NOT NULL,
    "ownerId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "kind" "ScheduleKind" NOT NULL,
    "startsAt" TIMESTAMP(3) NOT NULL,
    "endsAt" TIMESTAMP(3),
    "room" TEXT,
    "source" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "ScheduleEvent_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "AcademicTerm_ownerId_externalId_key" ON "AcademicTerm"("ownerId", "externalId");
CREATE UNIQUE INDEX "AcademicTerm_id_ownerId_key" ON "AcademicTerm"("id", "ownerId");
CREATE INDEX "AcademicTerm_ownerId_active_idx" ON "AcademicTerm"("ownerId", "active");

CREATE UNIQUE INDEX "Course_ownerId_termId_externalId_key" ON "Course"("ownerId", "termId", "externalId");
CREATE UNIQUE INDEX "Course_id_ownerId_key" ON "Course"("id", "ownerId");
CREATE INDEX "Course_ownerId_termId_archived_idx" ON "Course"("ownerId", "termId", "archived");

CREATE UNIQUE INDEX "ScheduleEvent_courseId_externalId_key" ON "ScheduleEvent"("courseId", "externalId");
CREATE INDEX "ScheduleEvent_ownerId_startsAt_idx" ON "ScheduleEvent"("ownerId", "startsAt");
CREATE INDEX "ScheduleEvent_courseId_startsAt_idx" ON "ScheduleEvent"("courseId", "startsAt");

ALTER TABLE "AcademicTerm" ADD CONSTRAINT "AcademicTerm_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Course" ADD CONSTRAINT "Course_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Course" ADD CONSTRAINT "Course_termId_ownerId_fkey" FOREIGN KEY ("termId", "ownerId") REFERENCES "AcademicTerm"("id", "ownerId") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ScheduleEvent" ADD CONSTRAINT "ScheduleEvent_courseId_ownerId_fkey" FOREIGN KEY ("courseId", "ownerId") REFERENCES "Course"("id", "ownerId") ON DELETE CASCADE ON UPDATE CASCADE;
