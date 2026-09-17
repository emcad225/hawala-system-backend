-- AlterTable
ALTER TABLE "Transfer" ADD COLUMN     "receivedAt" TIMESTAMP(3),
ADD COLUMN     "receivedById" TEXT,
ADD COLUMN     "receiverIdDocumentUrl" TEXT,
ADD COLUMN     "receiverIdentityVerified" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "receiverIdentityVerifiedAt" TIMESTAMP(3),
ADD COLUMN     "receiverIdentityVerifiedById" TEXT;

-- AddForeignKey
ALTER TABLE "Transfer" ADD CONSTRAINT "Transfer_receiverIdentityVerifiedById_fkey" FOREIGN KEY ("receiverIdentityVerifiedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Transfer" ADD CONSTRAINT "Transfer_receivedById_fkey" FOREIGN KEY ("receivedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
