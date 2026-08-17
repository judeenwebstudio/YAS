ALTER TABLE "Category" ADD COLUMN "isActive" BOOLEAN NOT NULL DEFAULT true;
CREATE TABLE "InventoryAdjustment" ("id" TEXT NOT NULL,"variantId" TEXT NOT NULL,"adminId" TEXT NOT NULL,"productTitle" TEXT NOT NULL,"variantSku" TEXT NOT NULL,"previousStock" INTEGER NOT NULL,"delta" INTEGER NOT NULL,"resultingStock" INTEGER NOT NULL,"reason" TEXT,"createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,CONSTRAINT "InventoryAdjustment_pkey" PRIMARY KEY ("id"));
CREATE INDEX "Category_isActive_name_idx" ON "Category"("isActive", "name");
CREATE INDEX "Product_categoryId_status_idx" ON "Product"("categoryId", "status");
CREATE INDEX "ProductVariant_stock_idx" ON "ProductVariant"("stock");
CREATE INDEX "InventoryAdjustment_variantId_createdAt_idx" ON "InventoryAdjustment"("variantId", "createdAt");
CREATE INDEX "InventoryAdjustment_adminId_createdAt_idx" ON "InventoryAdjustment"("adminId", "createdAt");
ALTER TABLE "InventoryAdjustment" ADD CONSTRAINT "InventoryAdjustment_variantId_fkey" FOREIGN KEY ("variantId") REFERENCES "ProductVariant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "InventoryAdjustment" ADD CONSTRAINT "InventoryAdjustment_adminId_fkey" FOREIGN KEY ("adminId") REFERENCES "AdminUser"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
