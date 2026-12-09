-- CreateTable
CREATE TABLE "assignment" (
    "id" TEXT NOT NULL,
    "offeringId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "instructions" TEXT NOT NULL,
    "category" TEXT NOT NULL DEFAULT 'Tugas',
    "points" INTEGER,
    "dueAt" TIMESTAMP(3),
    "allowLate" BOOLEAN NOT NULL DEFAULT false,
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "assignment_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "submission" (
    "id" TEXT NOT NULL,
    "assignmentId" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "submittedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "late" BOOLEAN NOT NULL DEFAULT false,
    "score" DECIMAL(6,2),
    "feedback" TEXT,
    "gradedById" TEXT,
    "gradedAt" TIMESTAMP(3),

    CONSTRAINT "submission_pkey" PRIMARY KEY ("id")
);

-- AlterTable
ALTER TABLE "Task" ADD COLUMN "assignmentId" TEXT;

-- CreateIndex
CREATE INDEX "assignment_offeringId_createdAt_idx" ON "assignment"("offeringId", "createdAt");
CREATE UNIQUE INDEX "submission_assignmentId_studentId_key" ON "submission"("assignmentId", "studentId");
CREATE INDEX "submission_studentId_submittedAt_idx" ON "submission"("studentId", "submittedAt");
CREATE UNIQUE INDEX "Task_ownerId_assignmentId_key" ON "Task"("ownerId", "assignmentId");

-- Data integrity
ALTER TABLE "assignment" ADD CONSTRAINT "assignment_points_check" CHECK ("points" IS NULL OR "points" BETWEEN 1 AND 1000);
ALTER TABLE "submission" ADD CONSTRAINT "submission_score_check" CHECK ("score" IS NULL OR "score" >= 0);

-- AddForeignKey
ALTER TABLE "assignment" ADD CONSTRAINT "assignment_offeringId_fkey" FOREIGN KEY ("offeringId") REFERENCES "class_offering"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "submission" ADD CONSTRAINT "submission_assignmentId_fkey" FOREIGN KEY ("assignmentId") REFERENCES "assignment"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "submission" ADD CONSTRAINT "submission_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Task" ADD CONSTRAINT "Task_assignmentId_fkey" FOREIGN KEY ("assignmentId") REFERENCES "assignment"("id") ON DELETE CASCADE ON UPDATE CASCADE;
