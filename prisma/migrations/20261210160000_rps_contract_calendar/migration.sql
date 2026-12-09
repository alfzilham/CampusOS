-- CreateEnum
CREATE TYPE "CalendarKind" AS ENUM ('ACADEMIC', 'HOLIDAY', 'EXAM', 'KRS', 'OTHER');

-- CreateTable
CREATE TABLE "rps" (
    "id" TEXT NOT NULL,
    "offeringId" TEXT NOT NULL,
    "objectives" TEXT NOT NULL,
    "weeks" JSONB NOT NULL,
    "references" JSONB NOT NULL DEFAULT '[]',
    "updatedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "rps_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "course_contract" (
    "id" TEXT NOT NULL,
    "offeringId" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "grading" JSONB NOT NULL,
    "minAttendancePercent" INTEGER NOT NULL DEFAULT 75,
    "updatedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "course_contract_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "calendar_event" (
    "id" TEXT NOT NULL,
    "semesterId" TEXT,
    "title" TEXT NOT NULL,
    "kind" "CalendarKind" NOT NULL DEFAULT 'ACADEMIC',
    "startsOn" DATE NOT NULL,
    "endsOn" DATE,
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "calendar_event_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "rps_offeringId_key" ON "rps"("offeringId");
CREATE UNIQUE INDEX "course_contract_offeringId_key" ON "course_contract"("offeringId");
CREATE INDEX "calendar_event_startsOn_idx" ON "calendar_event"("startsOn");

-- Data integrity
ALTER TABLE "course_contract" ADD CONSTRAINT "course_contract_attendance_check" CHECK ("minAttendancePercent" BETWEEN 0 AND 100);
ALTER TABLE "calendar_event" ADD CONSTRAINT "calendar_event_range_check" CHECK ("endsOn" IS NULL OR "endsOn" >= "startsOn");

-- AddForeignKey
ALTER TABLE "rps" ADD CONSTRAINT "rps_offeringId_fkey" FOREIGN KEY ("offeringId") REFERENCES "class_offering"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "course_contract" ADD CONSTRAINT "course_contract_offeringId_fkey" FOREIGN KEY ("offeringId") REFERENCES "class_offering"("id") ON DELETE CASCADE ON UPDATE CASCADE;
