-- CreateEnum
CREATE TYPE "ConsultationStatus" AS ENUM ('REQUESTED', 'SCHEDULED', 'COMPLETED', 'CANCELLED');
CREATE TYPE "FinalProjectStatus" AS ENUM ('PROPOSED', 'APPROVED', 'COMPLETED', 'REJECTED');

-- AlterTable
ALTER TABLE "student_profile" ADD COLUMN "advisorId" TEXT;

-- CreateTable
CREATE TABLE "consultation" (
    "id" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "advisorId" TEXT NOT NULL,
    "topic" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "status" "ConsultationStatus" NOT NULL DEFAULT 'REQUESTED',
    "scheduledAt" TIMESTAMP(3),
    "advisorNote" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "consultation_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "final_project" (
    "id" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "abstract" TEXT NOT NULL,
    "supervisorId" TEXT,
    "status" "FinalProjectStatus" NOT NULL DEFAULT 'PROPOSED',
    "decisionNote" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "final_project_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "final_project_log" (
    "id" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "entryDate" DATE NOT NULL,
    "summary" TEXT NOT NULL,
    "authorId" TEXT NOT NULL,
    "authorRole" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "final_project_log_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "student_profile_advisorId_idx" ON "student_profile"("advisorId");
CREATE INDEX "consultation_studentId_createdAt_idx" ON "consultation"("studentId", "createdAt");
CREATE INDEX "consultation_advisorId_status_idx" ON "consultation"("advisorId", "status");
CREATE UNIQUE INDEX "final_project_studentId_key" ON "final_project"("studentId");
CREATE INDEX "final_project_supervisorId_status_idx" ON "final_project"("supervisorId", "status");
CREATE INDEX "final_project_log_projectId_entryDate_idx" ON "final_project_log"("projectId", "entryDate");

-- AddForeignKey
ALTER TABLE "student_profile" ADD CONSTRAINT "student_profile_advisorId_fkey" FOREIGN KEY ("advisorId") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "consultation" ADD CONSTRAINT "consultation_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "consultation" ADD CONSTRAINT "consultation_advisorId_fkey" FOREIGN KEY ("advisorId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "final_project" ADD CONSTRAINT "final_project_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "final_project" ADD CONSTRAINT "final_project_supervisorId_fkey" FOREIGN KEY ("supervisorId") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "final_project_log" ADD CONSTRAINT "final_project_log_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "final_project"("id") ON DELETE CASCADE ON UPDATE CASCADE;
