-- Sozlamalar: bog'chaning to'liq tavsifi (admin PRD 3.3: "qisqa va to'liq tavsif")
ALTER TABLE "SiteSettings" ADD COLUMN "descriptionUz" TEXT;
ALTER TABLE "SiteSettings" ADD COLUMN "descriptionRu" TEXT;
ALTER TABLE "SiteSettings" ADD COLUMN "descriptionEn" TEXT;
