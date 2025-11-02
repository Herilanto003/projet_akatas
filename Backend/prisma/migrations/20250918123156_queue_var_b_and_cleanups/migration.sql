/*
  Warnings:

  - You are about to drop the column `heureEnregistrement` on the `fileattente` table. All the data in the column will be lost.
  - You are about to drop the column `rendezVousId` on the `fileattente` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[practicienId,patientId,dateKey]` on the table `FileAttente` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `patientId` to the `FileAttente` table without a default value. This is not possible if the table is not empty.
  - Added the required column `practicienId` to the `FileAttente` table without a default value. This is not possible if the table is not empty.
  - Added the required column `updatedAt` to the `FileAttente` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE `fileattente` DROP FOREIGN KEY `FileAttente_rendezVousId_fkey`;

-- DropIndex
DROP INDEX `FileAttente_rendezVousId_key` ON `fileattente`;

-- AlterTable
ALTER TABLE `fileattente` DROP COLUMN `heureEnregistrement`,
    DROP COLUMN `rendezVousId`,
    ADD COLUMN `acceptedRdvId` INTEGER NULL,
    ADD COLUMN `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    ADD COLUMN `dateKey` DATETIME(3) NULL,
    ADD COLUMN `note` TEXT NULL,
    ADD COLUMN `notifiedAt` DATETIME(3) NULL,
    ADD COLUMN `patientId` INTEGER NOT NULL,
    ADD COLUMN `pourQuand` DATETIME(3) NULL,
    ADD COLUMN `practicienId` INTEGER NOT NULL,
    ADD COLUMN `statut` ENUM('EN_ATTENTE', 'NOTIFIE', 'ACCEPTE', 'REFUSE', 'EXPIRE') NOT NULL DEFAULT 'EN_ATTENTE',
    ADD COLUMN `updatedAt` DATETIME(3) NOT NULL;

-- AlterTable
ALTER TABLE `message` MODIFY `dateEnvoi` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3);

-- AlterTable
ALTER TABLE `rendezvous` ADD COLUMN `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    ADD COLUMN `updatedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3);

-- AlterTable
ALTER TABLE `utilisateur` ALTER COLUMN `updatedAt` DROP DEFAULT;

-- CreateIndex
CREATE INDEX `FileAttente_practicienId_dateKey_statut_position_idx` ON `FileAttente`(`practicienId`, `dateKey`, `statut`, `position`);

-- CreateIndex
CREATE INDEX `FileAttente_patientId_createdAt_idx` ON `FileAttente`(`patientId`, `createdAt`);

-- CreateIndex
CREATE UNIQUE INDEX `FileAttente_practicienId_patientId_dateKey_key` ON `FileAttente`(`practicienId`, `patientId`, `dateKey`);

-- CreateIndex
CREATE INDEX `RendezVous_patientId_dateheure_idx` ON `RendezVous`(`patientId`, `dateheure`);

-- AddForeignKey
ALTER TABLE `FileAttente` ADD CONSTRAINT `FileAttente_practicienId_fkey` FOREIGN KEY (`practicienId`) REFERENCES `Practicien`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `FileAttente` ADD CONSTRAINT `FileAttente_patientId_fkey` FOREIGN KEY (`patientId`) REFERENCES `Patient`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `FileAttente` ADD CONSTRAINT `FileAttente_acceptedRdvId_fkey` FOREIGN KEY (`acceptedRdvId`) REFERENCES `RendezVous`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
