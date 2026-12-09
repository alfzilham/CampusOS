-- CreateEnum
CREATE TYPE "EnrollmentStatus" AS ENUM ('ENROLLED', 'DROPPED');

-- CreateTable
CREATE TABLE "semester" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "startsOn" DATE NOT NULL,
    "endsOn" DATE NOT NULL,
    "krsOpensAt" TIMESTAMP(3) NOT NULL,
    "krsClosesAt" TIMESTAMP(3) NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "semester_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "class_offering" (
    "id" TEXT NOT NULL,
    "semesterId" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "section" TEXT NOT NULL DEFAULT 'A',
    "sks" INTEGER NOT NULL,
    "lecturerId" TEXT,
    "room" TEXT,
    "joinCode" TEXT NOT NULL,
    "capacity" INTEGER,
    "archived" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "class_offering_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "class_meeting" (
    "id" TEXT NOT NULL,
    "offeringId" TEXT NOT NULL,
    "weekday" INTEGER NOT NULL,
    "startMinute" INTEGER NOT NULL,
    "endMinute" INTEGER NOT NULL,
    "room" TEXT,
    "kind" "ScheduleKind" NOT NULL DEFAULT 'KULIAH',

    CONSTRAINT "class_meeting_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "enrollment" (
    "id" TEXT NOT NULL,
    "offeringId" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "status" "EnrollmentStatus" NOT NULL DEFAULT 'ENROLLED',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "droppedAt" TIMESTAMP(3),

    CONSTRAINT "enrollment_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "semester_code_key" ON "semester"("code");
CREATE INDEX "semester_active_idx" ON "semester"("active");
CREATE UNIQUE INDEX "class_offering_joinCode_key" ON "class_offering"("joinCode");
CREATE UNIQUE INDEX "class_offering_semesterId_code_section_key" ON "class_offering"("semesterId", "code", "section");
CREATE INDEX "class_offering_semesterId_archived_idx" ON "class_offering"("semesterId", "archived");
CREATE INDEX "class_offering_lecturerId_idx" ON "class_offering"("lecturerId");
CREATE INDEX "class_meeting_offeringId_idx" ON "class_meeting"("offeringId");
CREATE UNIQUE INDEX "enrollment_offeringId_studentId_key" ON "enrollment"("offeringId", "studentId");
CREATE INDEX "enrollment_studentId_status_idx" ON "enrollment"("studentId", "status");

-- Data integrity
ALTER TABLE "class_offering" ADD CONSTRAINT "class_offering_sks_check" CHECK ("sks" BETWEEN 1 AND 12);
ALTER TABLE "class_meeting" ADD CONSTRAINT "class_meeting_time_check" CHECK ("weekday" BETWEEN 1 AND 7 AND "startMinute" >= 0 AND "endMinute" <= 1440 AND "startMinute" < "endMinute");

-- AddForeignKey
ALTER TABLE "class_offering" ADD CONSTRAINT "class_offering_semesterId_fkey" FOREIGN KEY ("semesterId") REFERENCES "semester"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "class_offering" ADD CONSTRAINT "class_offering_lecturerId_fkey" FOREIGN KEY ("lecturerId") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "class_meeting" ADD CONSTRAINT "class_meeting_offeringId_fkey" FOREIGN KEY ("offeringId") REFERENCES "class_offering"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "enrollment" ADD CONSTRAINT "enrollment_offeringId_fkey" FOREIGN KEY ("offeringId") REFERENCES "class_offering"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "enrollment" ADD CONSTRAINT "enrollment_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;
