ALTER TABLE "Order"
  ADD COLUMN "checkoutIdempotencyKey" TEXT,
  ADD COLUMN "confirmationToken" TEXT;

CREATE UNIQUE INDEX "Order_checkoutIdempotencyKey_key" ON "Order"("checkoutIdempotencyKey");
CREATE UNIQUE INDEX "Order_confirmationToken_key" ON "Order"("confirmationToken");
