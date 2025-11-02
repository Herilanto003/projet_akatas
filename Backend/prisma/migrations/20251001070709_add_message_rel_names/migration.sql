/*
  Warnings:

  - A unique constraint covering the columns `[clientMessageId]` on the table `Message` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `destType` to the `Message` table without a default value. This is not possible if the table is not empty.
  - Added the required column `senderId` to the `Message` table without a default value. This is not possible if the table is not empty.
  - Added the required column `threadKey` to the `Message` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE `message` DROP FOREIGN KEY `Message_patientId_fkey`;

-- DropForeignKey
ALTER TABLE `message` DROP FOREIGN KEY `Message_practicienId_fkey`;

-- DropIndex
DROP INDEX `Message_patientId_fkey` ON `message`;

-- DropIndex
DROP INDEX `Message_practicienId_fkey` ON `message`;

-- AlterTable
ALTER TABLE `message` ADD COLUMN `adminId` INTEGER NULL,
    ADD COLUMN `clientMessageId` VARCHAR(191) NULL,
    ADD COLUMN `deletedAt` DATETIME(3) NULL,
    ADD COLUMN `destType` ENUM('PATIENT', 'PRACTICIEN', 'ADMIN') NOT NULL,
    ADD COLUMN `readAt` DATETIME(3) NULL,
    ADD COLUMN `senderId` INTEGER NOT NULL,
    ADD COLUMN `status` ENUM('SENT', 'DELIVERED', 'READ') NOT NULL DEFAULT 'SENT',
    ADD COLUMN `threadKey` VARCHAR(191) NOT NULL,
    MODIFY `practicienId` INTEGER NULL,
    MODIFY `patientId` INTEGER NULL;

-- AlterTable
ALTER TABLE `rendezvous` ALTER COLUMN `updatedAt` DROP DEFAULT;

-- AlterTable
ALTER TABLE `utilisateur` ALTER COLUMN `updatedAt` DROP DEFAULT;

-- CreateIndex
CREATE UNIQUE INDEX `Message_clientMessageId_key` ON `Message`(`clientMessageId`);

-- CreateIndex
CREATE INDEX `Message_threadKey_dateEnvoi_idx` ON `Message`(`threadKey`, `dateEnvoi`);

-- CreateIndex
CREATE INDEX `Message_destType_patientId_practicienId_adminId_idx` ON `Message`(`destType`, `patientId`, `practicienId`, `adminId`);

-- AddForeignKey
ALTER TABLE `Message` ADD CONSTRAINT `Message_senderId_fkey` FOREIGN KEY (`senderId`) REFERENCES `Utilisateur`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Message` ADD CONSTRAINT `Message_practicienId_fkey` FOREIGN KEY (`practicienId`) REFERENCES `Practicien`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Message` ADD CONSTRAINT `Message_patientId_fkey` FOREIGN KEY (`patientId`) REFERENCES `Patient`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Message` ADD CONSTRAINT `Message_adminId_fkey` FOREIGN KEY (`adminId`) REFERENCES `Utilisateur`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
