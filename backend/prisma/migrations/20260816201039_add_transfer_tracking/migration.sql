-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "TransferStatus" ADD VALUE 'IN_TRANSIT';
ALTER TYPE "TransferStatus" ADD VALUE 'ARRIVED_AT_OFFICE';

-- AlterTable
ALTER TABLE "Transfer" ADD COLUMN     "arrivedAtOfficeAt" TIMESTAMP(3),
ADD COLUMN     "arrivedAtOfficeById" TEXT,
ADD COLUMN     "dispatchedAt" TIMESTAMP(3),
ADD COLUMN     "dispatchedById" TEXT;

-- AddForeignKey
ALTER TABLE "Transfer" ADD CONSTRAINT "Transfer_dispatchedById_fkey" FOREIGN KEY ("dispatchedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Transfer" ADD CONSTRAINT "Transfer_arrivedAtOfficeById_fkey" FOREIGN KEY ("arrivedAtOfficeById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
