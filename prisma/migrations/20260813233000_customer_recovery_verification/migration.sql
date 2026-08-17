-- Backward-compatible account recovery and verification support.
ALTER TABLE "Customer"
  ADD COLUMN "emailVerifiedAt" TIMESTAMP(3),
  ADD COLUMN "sessionVersion" INTEGER NOT NULL DEFAULT 0;

CREATE TYPE "CustomerTokenType" AS ENUM ('PASSWORD_RESET', 'EMAIL_VERIFICATION');

CREATE TABLE "CustomerAuthToken" (
  "id" TEXT NOT NULL,
  "customerId" TEXT NOT NULL,
  "type" "CustomerTokenType" NOT NULL,
  "tokenHash" TEXT NOT NULL,
  "expiresAt" TIMESTAMP(3) NOT NULL,
  "usedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "CustomerAuthToken_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "CustomerAuthToken_tokenHash_key" ON "CustomerAuthToken"("tokenHash");
CREATE INDEX "CustomerAuthToken_customerId_type_usedAt_idx" ON "CustomerAuthToken"("customerId", "type", "usedAt");
CREATE INDEX "CustomerAuthToken_expiresAt_idx" ON "CustomerAuthToken"("expiresAt");
ALTER TABLE "CustomerAuthToken" ADD CONSTRAINT "CustomerAuthToken_customerId_fkey"
  FOREIGN KEY ("customerId") REFERENCES "Customer"("id") ON DELETE CASCADE ON UPDATE CASCADE;
