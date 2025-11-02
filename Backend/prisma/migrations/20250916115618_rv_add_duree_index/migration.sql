-- AlterTable
ALTER TABLE `rendezvous` ADD COLUMN `dureeMinutes` INTEGER NOT NULL DEFAULT 30;

-- CreateIndex
CREATE INDEX `RendezVous_practicienId_dateheure_idx` ON `RendezVous`(`practicienId`, `dateheure`);
