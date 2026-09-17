-- CreateEnum
CREATE TYPE "BalanceCurrency" AS ENUM ('USD', 'EUR', 'TRY');

-- AlterTable
ALTER TABLE "BalanceTransaction" ADD COLUMN     "currency" "BalanceCurrency";

-- CreateTable
CREATE TABLE "UserBalance" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "currency" "BalanceCurrency" NOT NULL,
    "balance" DECIMAL(18,2) NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "UserBalance_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "UserBalance_userId_idx" ON "UserBalance"("userId");

-- CreateIndex
CREATE INDEX "UserBalance_currency_idx" ON "UserBalance"("currency");

-- CreateIndex
CREATE UNIQUE INDEX "UserBalance_userId_currency_key" ON "UserBalance"("userId", "currency");

-- CreateIndex
CREATE INDEX "BalanceTransaction_userId_idx" ON "BalanceTransaction"("userId");

-- CreateIndex
CREATE INDEX "BalanceTransaction_currency_idx" ON "BalanceTransaction"("currency");

-- CreateIndex
CREATE INDEX "BalanceTransaction_type_idx" ON "BalanceTransaction"("type");

-- CreateIndex
CREATE INDEX "TransferHistory_transferId_idx" ON "TransferHistory"("transferId");

-- CreateIndex
CREATE INDEX "TransferHistory_userId_idx" ON "TransferHistory"("userId");

-- AddForeignKey
ALTER TABLE "UserBalance" ADD CONSTRAINT "UserBalance_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
