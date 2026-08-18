-- CreateEnum
CREATE TYPE "NavigationPlacement" AS ENUM ('HEADER', 'FOOTER', 'BOTH');

-- CreateEnum
CREATE TYPE "NavigationItemType" AS ENUM ('LINK', 'DROPDOWN', 'MEGA_MENU', 'GROUP_HEADING');

-- CreateTable
CREATE TABLE "NavigationItem" (
    "id" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "href" TEXT,
    "parentId" TEXT,
    "type" "NavigationItemType" NOT NULL DEFAULT 'LINK',
    "placement" "NavigationPlacement" NOT NULL DEFAULT 'HEADER',
    "groupLabel" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "openInNewTab" BOOLEAN NOT NULL DEFAULT false,
    "isArchived" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "NavigationItem_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "NavigationItem_placement_isActive_isArchived_sortOrder_idx" ON "NavigationItem"("placement", "isActive", "isArchived", "sortOrder");

-- CreateIndex
CREATE INDEX "NavigationItem_parentId_idx" ON "NavigationItem"("parentId");

-- AddForeignKey
ALTER TABLE "NavigationItem" ADD CONSTRAINT "NavigationItem_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "NavigationItem"("id") ON DELETE CASCADE ON UPDATE CASCADE;
