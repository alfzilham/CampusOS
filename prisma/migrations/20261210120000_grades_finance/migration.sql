-- CreateEnum
CREATE TYPE "FinanceStatus" AS ENUM ('BILLED', 'PAID', 'OVERDUE', 'WAIVED');

-- CreateTable
CREATE TABLE "grade" (
    "id" TEXT NOT NULL,
    "enrollmentId" TEXT NOT NULL,
    "score" DECIMAL(5,2),
    "letter" TEXT,
    "points" DECIMAL(3,2),
    "published" BOOLEAN NOT NULL DEFAULT false,
    "gradedById" TEXT,
    "gradedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "grade_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "finance_record" (
    "id" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "semesterId" TEXT,
    "description" TEXT NOT NULL,
    "amountIdr" INTEGER NOT NULL,
    "status" "FinanceStatus" NOT NULL DEFAULT 'BILLED',
    "dueOn" DATE,
    "paidOn" DATE,
    "reference" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "finance_record_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "grade_enrollmentId_key" ON "grade"("enrollmentId");
CREATE INDEX "finance_record_studentId_createdAt_idx" ON "finance_record"("studentId", "createdAt");
CREATE INDEX "finance_record_studentId_status_idx" ON "finance_record"("studentId", "status");

-- Data integrity
ALTER TABLE "grade" ADD CONSTRAINT "grade_score_check" CHECK ("score" IS NULL OR ("score" >= 0 AND "score" <= 100));
ALTER TABLE "grade" ADD CONSTRAINT "grade_points_check" CHECK ("points" IS NULL OR ("points" >= 0 AND "points" <= 4));
ALTER TABLE "finance_record" ADD CONSTRAINT "finance_record_amount_check" CHECK ("amountIdr" >= 0);

-- AddForeignKey
ALTER TABLE "grade" ADD CONSTRAINT "grade_enrollmentId_fkey" FOREIGN KEY ("enrollmentId") REFERENCES "enrollment"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "finance_record" ADD CONSTRAINT "finance_record_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;
