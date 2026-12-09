-- CreateTable
CREATE TABLE "lab_assignment" (
    "id" TEXT NOT NULL,
    "offeringId" TEXT NOT NULL,
    "assistantId" TEXT NOT NULL,
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "lab_assignment_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "lab_assignment_offeringId_assistantId_key" ON "lab_assignment"("offeringId", "assistantId");
CREATE INDEX "lab_assignment_assistantId_idx" ON "lab_assignment"("assistantId");

-- AddForeignKey
ALTER TABLE "lab_assignment" ADD CONSTRAINT "lab_assignment_offeringId_fkey" FOREIGN KEY ("offeringId") REFERENCES "class_offering"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "lab_assignment" ADD CONSTRAINT "lab_assignment_assistantId_fkey" FOREIGN KEY ("assistantId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;
