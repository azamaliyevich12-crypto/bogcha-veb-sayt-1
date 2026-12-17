-- 3-bosqich: Boshliq paneli (xodimlar KPI, oylik statistika, AI tahlil)
CREATE TYPE "ChatSentiment" AS ENUM ('POSITIVE', 'NEUTRAL', 'NEGATIVE');

ALTER TABLE "Lead" ADD COLUMN "assignedAdminId" TEXT;
ALTER TABLE "Lead" ADD COLUMN "firstCalledAt" TIMESTAMP(3);
ALTER TABLE "Lead" ADD COLUMN "tourScheduledAt" TIMESTAMP(3);
ALTER TABLE "Lead" ADD COLUMN "enrolledAt" TIMESTAMP(3);
ALTER TABLE "Lead" ADD CONSTRAINT "Lead_assignedAdminId_fkey" FOREIGN KEY ("assignedAdminId") REFERENCES "AdminAccessCode"("id") ON DELETE SET NULL ON UPDATE CASCADE;
CREATE INDEX "Lead_assignedAdminId_idx" ON "Lead"("assignedAdminId");
CREATE INDEX "Lead_enrolledAt_idx" ON "Lead"("enrolledAt");

-- Mavjud arizalar: holat sanasini taxminan oxirgi o'zgarish vaqtidan olamiz
UPDATE "Lead" SET "enrolledAt" = "updatedAt" WHERE "status" = 'ENROLLED';
UPDATE "Lead" SET "tourScheduledAt" = "updatedAt" WHERE "status" = 'SCHEDULED';
UPDATE "Lead" SET "firstCalledAt" = "updatedAt" WHERE "status" <> 'NEW';

ALTER TABLE "AdminAccessCode" ADD COLUMN "position" TEXT;

ALTER TABLE "ChatSession" ADD COLUMN "sentiment" "ChatSentiment";
ALTER TABLE "ChatSession" ADD COLUMN "topic" TEXT;
ALTER TABLE "ChatSession" ADD COLUMN "isResolved" BOOLEAN;
ALTER TABLE "ChatSession" ADD COLUMN "openQuestion" TEXT;
ALTER TABLE "ChatSession" ADD COLUMN "analyzedAt" TIMESTAMP(3);
CREATE INDEX "ChatSession_createdAt_idx" ON "ChatSession"("createdAt");
