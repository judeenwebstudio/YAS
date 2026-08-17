ALTER TABLE "Order"
ADD COLUMN "cancelledAt" TIMESTAMP(3),
ADD COLUMN "cancellationReason" TEXT,
ADD COLUMN "inventoryRestoredAt" TIMESTAMP(3);

CREATE INDEX "Order_status_inventoryRestoredAt_idx" ON "Order"("status", "inventoryRestoredAt");
