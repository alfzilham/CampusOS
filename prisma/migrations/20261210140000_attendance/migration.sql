-- CreateEnum
CREATE TYPE "AttendanceStatus" AS ENUM ('PRESENT', 'PERMITTED', 'SICK', 'ABSENT');
CREATE TYPE "AttendanceMethod" AS ENUM ('QR', 'MANUAL');

-- CreateTable
CREATE TABLE "attendance_session" (
    "id" TEXT NOT NULL,
    "offeringId" TEXT NOT NULL,
    "meetingNumber" INTEGER NOT NULL,
    "opensAt" TIMESTAMP(3) NOT NULL,
    "closesAt" TIMESTAMP(3) NOT NULL,
    "closedAt" TIMESTAMP(3),
    "qrSecret" TEXT NOT NULL,
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "attendance_session_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "attendance_record" (
    "id" TEXT NOT NULL,
    "sessionId" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "status" "AttendanceStatus" NOT NULL,
    "method" "AttendanceMethod" NOT NULL,
    "markedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "markedById" TEXT,

    CONSTRAINT "attendance_record_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "attendance_session_offeringId_meetingNumber_key" ON "attendance_session"("offeringId", "meetingNumber");
CREATE INDEX "attendance_session_offeringId_opensAt_idx" ON "attendance_session"("offeringId", "opensAt");
CREATE UNIQUE INDEX "attendance_record_sessionId_studentId_key" ON "attendance_record"("sessionId", "studentId");
CREATE INDEX "attendance_record_studentId_markedAt_idx" ON "attendance_record"("studentId", "markedAt");

-- Data integrity
ALTER TABLE "attendance_session" ADD CONSTRAINT "attendance_session_window_check" CHECK ("opensAt" < "closesAt" AND "meetingNumber" BETWEEN 1 AND 40);

-- AddForeignKey
ALTER TABLE "attendance_session" ADD CONSTRAINT "attendance_session_offeringId_fkey" FOREIGN KEY ("offeringId") REFERENCES "class_offering"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "attendance_record" ADD CONSTRAINT "attendance_record_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "attendance_session"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "attendance_record" ADD CONSTRAINT "attendance_record_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;
