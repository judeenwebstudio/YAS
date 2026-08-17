-- Preserve provider catalogue identity separately while making ProductVariant.qikinkSku
-- the canonical Qikink My Products Store SKU used for order fulfilment.
ALTER TABLE "Product"
ADD COLUMN "qikinkProductId" TEXT,
ADD COLUMN "qikinkDesignSku" TEXT;

ALTER TABLE "ProductVariant"
ADD COLUMN "qikinkProductSku" TEXT;

CREATE UNIQUE INDEX "Product_qikinkProductId_key" ON "Product"("qikinkProductId");
CREATE UNIQUE INDEX "ProductVariant_qikinkProductSku_key" ON "ProductVariant"("qikinkProductSku");
