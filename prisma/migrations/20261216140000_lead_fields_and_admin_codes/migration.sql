-- Lead: PRD v1.3 maydonlari (mavjud ma'lumotlar saqlanadi — ustunlar qayta nomlanadi)
ALTER TYPE "LeadStatus" RENAME VALUE 'CONTACTED' TO 'CALLED';
ALTER TYPE "LeadStatus" ADD VALUE 'NO_ANSWER' AFTER 'CALLED';

ALTER TABLE "Lead" RENAME COLUMN "childName" TO "childFullName";
ALTER TABLE "Lead" RENAME COLUMN "preferredLang" TO "preferredLanguage";
ALTER TABLE "Lead" ALTER COLUMN "parentName" DROP NOT NULL;
ALTER TABLE "Lead" ADD COLUMN "address" TEXT NOT NULL DEFAULT '';
ALTER TABLE "Lead" ALTER COLUMN "address" DROP DEFAULT;
ALTER TABLE "Lead" ADD COLUMN "callNotes" TEXT;
ALTER TABLE "Lead" ADD COLUMN "nextCallAt" TIMESTAMP(3);

CREATE INDEX "Lead_nextCallAt_idx" ON "Lead"("nextCallAt");

-- Admin panelga kirish kodlari
CREATE TYPE "AdminRole" AS ENUM ('SUPER_ADMIN', 'MANAGER');

CREATE TABLE "AdminAccessCode" (
    "id" TEXT NOT NULL,
    "codeHash" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "role" "AdminRole" NOT NULL DEFAULT 'MANAGER',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "lastUsedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AdminAccessCode_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "AdminAccessCode_codeHash_key" ON "AdminAccessCode"("codeHash");
