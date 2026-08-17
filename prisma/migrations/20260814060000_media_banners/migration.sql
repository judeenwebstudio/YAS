CREATE TYPE "MediaType" AS ENUM ('IMAGE');
CREATE TYPE "BannerPlacement" AS ENUM ('HOMEPAGE_HERO', 'HOMEPAGE_PROMO');

CREATE TABLE "MediaAsset" (
  "id" TEXT NOT NULL,
  "type" "MediaType" NOT NULL DEFAULT 'IMAGE',
  "title" TEXT NOT NULL,
  "altText" TEXT NOT NULL,
  "publicUrl" TEXT NOT NULL,
  "providerPublicId" TEXT,
  "width" INTEGER,
  "height" INTEGER,
  "mimeType" TEXT NOT NULL,
  "fileSize" INTEGER,
  "archived" BOOLEAN NOT NULL DEFAULT false,
  "deletedAt" TIMESTAMP(3),
  "createdByAdminId" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "MediaAsset_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Banner" (
  "id" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "placement" "BannerPlacement" NOT NULL DEFAULT 'HOMEPAGE_HERO',
  "desktopMediaId" TEXT NOT NULL,
  "mobileMediaId" TEXT,
  "eyebrow" TEXT,
  "heading" TEXT,
  "subheading" TEXT,
  "primaryButtonLabel" TEXT,
  "primaryButtonUrl" TEXT,
  "secondaryButtonLabel" TEXT,
  "secondaryButtonUrl" TEXT,
  "active" BOOLEAN NOT NULL DEFAULT false,
  "startAt" TIMESTAMP(3),
  "endAt" TIMESTAMP(3),
  "sortOrder" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Banner_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "MediaAsset_type_archived_createdAt_idx" ON "MediaAsset"("type", "archived", "createdAt");
CREATE INDEX "Banner_placement_active_startAt_endAt_sortOrder_idx" ON "Banner"("placement", "active", "startAt", "endAt", "sortOrder");
ALTER TABLE "MediaAsset" ADD CONSTRAINT "MediaAsset_createdByAdminId_fkey" FOREIGN KEY ("createdByAdminId") REFERENCES "AdminUser"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Banner" ADD CONSTRAINT "Banner_desktopMediaId_fkey" FOREIGN KEY ("desktopMediaId") REFERENCES "MediaAsset"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Banner" ADD CONSTRAINT "Banner_mobileMediaId_fkey" FOREIGN KEY ("mobileMediaId") REFERENCES "MediaAsset"("id") ON DELETE SET NULL ON UPDATE CASCADE;
