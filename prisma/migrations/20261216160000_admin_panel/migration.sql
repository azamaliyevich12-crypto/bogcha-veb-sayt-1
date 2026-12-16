-- Sozlamalar: mo'ljal va qisqa tavsif (admin panel CMS)
ALTER TABLE "SiteSettings" ADD COLUMN "landmarkUz" TEXT;
ALTER TABLE "SiteSettings" ADD COLUMN "landmarkRu" TEXT;
ALTER TABLE "SiteSettings" ADD COLUMN "landmarkEn" TEXT;
ALTER TABLE "SiteSettings" ADD COLUMN "aboutUz" TEXT;
ALTER TABLE "SiteSettings" ADD COLUMN "aboutRu" TEXT;
ALTER TABLE "SiteSettings" ADD COLUMN "aboutEn" TEXT;

-- Admin panel jurnali
CREATE TABLE "AdminActivity" (
    "id" TEXT NOT NULL,
    "adminId" TEXT,
    "adminLabel" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "entity" TEXT,
    "entityId" TEXT,
    "details" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AdminActivity_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "AdminActivity_entity_entityId_idx" ON "AdminActivity"("entity", "entityId");
CREATE INDEX "AdminActivity_createdAt_idx" ON "AdminActivity"("createdAt");

ALTER TABLE "AdminActivity" ADD CONSTRAINT "AdminActivity_adminId_fkey" FOREIGN KEY ("adminId") REFERENCES "AdminAccessCode"("id") ON DELETE SET NULL ON UPDATE CASCADE;
