/*
  Warnings:

  - Added the required column `deliveryOfficeId` to the `Transfer` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "Transfer" ADD COLUMN     "deliveryOfficeId" TEXT NOT NULL;

-- AddForeignKey
ALTER TABLE "Transfer" ADD CONSTRAINT "Transfer_deliveryOfficeId_fkey" FOREIGN KEY ("deliveryOfficeId") REFERENCES "DeliveryOffice"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
