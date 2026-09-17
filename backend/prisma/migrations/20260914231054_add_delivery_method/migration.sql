-- AlterTable
ALTER TABLE "Transfer" ADD COLUMN     "deliveryMethod" TEXT NOT NULL DEFAULT 'CASH',
ADD COLUMN     "walletPhone" TEXT;
