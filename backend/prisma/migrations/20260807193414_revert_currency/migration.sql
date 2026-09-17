/*
  Warnings:

  - You are about to drop the column `currencyId` on the `Transfer` table. All the data in the column will be lost.
  - Added the required column `currency` to the `Transfer` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE "Transfer" DROP CONSTRAINT "Transfer_currencyId_fkey";

-- AlterTable
ALTER TABLE "Transfer" DROP COLUMN "currencyId",
ADD COLUMN     "currency" TEXT NOT NULL;
