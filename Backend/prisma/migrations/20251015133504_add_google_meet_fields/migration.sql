/*
  Warnings:

  - A unique constraint covering the columns `[googleEventId]` on the table `RendezVous` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE `practicien` ADD COLUMN `googleAccessToken` VARCHAR(191) NULL,
    ADD COLUMN `googleRefreshToken` VARCHAR(191) NULL,
    ADD COLUMN `googleTokenExpiry` DATETIME(3) NULL;

-- AlterTable
ALTER TABLE `rendezvous` ADD COLUMN `acceptedAt` DATETIME(3) NULL,
    ADD COLUMN `googleEventId` VARCHAR(191) NULL,
    ADD COLUMN `meetLink` VARCHAR(191) NULL,
    ADD COLUMN `organizerEmail` VARCHAR(191) NULL,
    ADD COLUMN `videoStatus` VARCHAR(191) NULL,
    ALTER COLUMN `updatedAt` DROP DEFAULT;

-- AlterTable
ALTER TABLE `utilisateur` ALTER COLUMN `updatedAt` DROP DEFAULT;

-- CreateIndex
CREATE UNIQUE INDEX `RendezVous_googleEventId_key` ON `RendezVous`(`googleEventId`);
