-- CreateEnum
CREATE TYPE "RoleRequestStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

-- CreateTable
CREATE TABLE "role_request" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "requestedRole" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "status" "RoleRequestStatus" NOT NULL DEFAULT 'PENDING',
    "decidedById" TEXT,
    "decidedAt" TIMESTAMP(3),
    "decisionNote" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "role_request_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "role_request_status_createdAt_idx" ON "role_request"("status", "createdAt");

-- CreateIndex
CREATE INDEX "role_request_userId_createdAt_idx" ON "role_request"("userId", "createdAt");

-- At most one pending request per user (not expressible in the Prisma schema).
CREATE UNIQUE INDEX "role_request_one_pending_per_user" ON "role_request"("userId") WHERE "status" = 'PENDING';

-- AddForeignKey
ALTER TABLE "role_request" ADD CONSTRAINT "role_request_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;
