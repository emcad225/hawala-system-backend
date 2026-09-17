-- Add audit fields to BalanceTransaction
ALTER TABLE "BalanceTransaction"
ADD COLUMN "performedById" TEXT,
ADD COLUMN "transferId" TEXT;

-- Convert existing Transfer currencies safely
ALTER TABLE "Transfer"
ALTER COLUMN "currency" TYPE "BalanceCurrency"
USING "currency"::"BalanceCurrency";

-- Add delivery office to users
ALTER TABLE "User"
ADD COLUMN "deliveryOfficeId" TEXT;

-- Indexes
CREATE INDEX "BalanceTransaction_transferId_idx"
ON "BalanceTransaction"("transferId");

CREATE INDEX "BalanceTransaction_performedById_idx"
ON "BalanceTransaction"("performedById");

CREATE INDEX "User_deliveryOfficeId_idx"
ON "User"("deliveryOfficeId");

-- Foreign keys
ALTER TABLE "User"
ADD CONSTRAINT "User_deliveryOfficeId_fkey"
FOREIGN KEY ("deliveryOfficeId")
REFERENCES "DeliveryOffice"("id")
ON DELETE SET NULL
ON UPDATE CASCADE;

ALTER TABLE "BalanceTransaction"
ADD CONSTRAINT "BalanceTransaction_transferId_fkey"
FOREIGN KEY ("transferId")
REFERENCES "Transfer"("id")
ON DELETE RESTRICT
ON UPDATE CASCADE;

ALTER TABLE "BalanceTransaction"
ADD CONSTRAINT "BalanceTransaction_performedById_fkey"
FOREIGN KEY ("performedById")
REFERENCES "User"("id")
ON DELETE SET NULL
ON UPDATE CASCADE;