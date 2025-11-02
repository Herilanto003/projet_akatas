/*
  Warnings:

  - You are about to drop the column `duree` on the `consultation` table. All the data in the column will be lost.
  - You are about to drop the column `lienAppel` on the `consultation` table. All the data in the column will be lost.
  - You are about to drop the column `typeAppel` on the `consultation` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[rendezVousId]` on the table `Consultation` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[provider,roomName]` on the table `Consultation` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `joinUrl` to the `Consultation` table without a default value. This is not possible if the table is not empty.
  - Added the required column `roomName` to the `Consultation` table without a default value. This is not possible if the table is not empty.
  - Added the required column `updatedAt` to the `Consultation` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE `consultation` DROP FOREIGN KEY `Consultation_rendezVousId_fkey`;

-- DropIndex
DROP INDEX `Consultation_rendezVousId_fkey` ON `consultation`;

-- AlterTable
ALTER TABLE `consultation` DROP COLUMN `duree`,
    DROP COLUMN `lienAppel`,
    DROP COLUMN `typeAppel`,
    ADD COLUMN `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    ADD COLUMN `dureeMinutes` INTEGER NULL,
    ADD COLUMN `endedAt` DATETIME(3) NULL,
    ADD COLUMN `joinUrl` VARCHAR(191) NOT NULL,
    ADD COLUMN `passcode` VARCHAR(191) NULL,
    ADD COLUMN `provider` ENUM('JITSI', 'WEBRTC', 'ZOOM', 'VONAGE') NOT NULL DEFAULT 'JITSI',
    ADD COLUMN `roomName` VARCHAR(191) NOT NULL,
    ADD COLUMN `startedAt` DATETIME(3) NULL,
    ADD COLUMN `statut` ENUM('PLANIFIEE', 'OUVERTE', 'TERMINEE', 'ANNULEE') NOT NULL DEFAULT 'PLANIFIEE',
    ADD COLUMN `type` ENUM('VIDEO', 'AUDIO') NOT NULL DEFAULT 'VIDEO',
    ADD COLUMN `updatedAt` DATETIME(3) NOT NULL;

-- AlterTable
ALTER TABLE `rendezvous` ALTER COLUMN `updatedAt` DROP DEFAULT;

-- AlterTable
ALTER TABLE `utilisateur` ALTER COLUMN `updatedAt` DROP DEFAULT;

-- CreateIndex
CREATE UNIQUE INDEX `Consultation_rendezVousId_key` ON `Consultation`(`rendezVousId`);

-- CreateIndex
CREATE INDEX `Consultation_statut_createdAt_idx` ON `Consultation`(`statut`, `createdAt`);

-- CreateIndex
CREATE UNIQUE INDEX `Consultation_provider_roomName_key` ON `Consultation`(`provider`, `roomName`);

-- AddForeignKey
ALTER TABLE `Consultation` ADD CONSTRAINT `Consultation_rendezVousId_fkey` FOREIGN KEY (`rendezVousId`) REFERENCES `RendezVous`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
