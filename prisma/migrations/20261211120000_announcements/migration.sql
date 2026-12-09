-- CreateTable
CREATE TABLE "announcement" (
    "id" TEXT NOT NULL,
    "offeringId" TEXT NOT NULL,
    "authorId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "announcement_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "announcement_offeringId_createdAt_idx" ON "announcement"("offeringId", "createdAt");

-- AddForeignKey
ALTER TABLE "announcement" ADD CONSTRAINT "announcement_offeringId_fkey" FOREIGN KEY ("offeringId") REFERENCES "class_offering"("id") ON DELETE CASCADE ON UPDATE CASCADE;
