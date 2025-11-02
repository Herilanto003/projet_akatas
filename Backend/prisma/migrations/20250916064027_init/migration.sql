/*
  Warnings:

  - A unique constraint covering the columns `[utilisateurId,publicationId]` on the table `Reaction` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[utilisateurId,publicationId]` on the table `Signalement` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE `publication` ADD COLUMN `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3);

-- CreateIndex
CREATE UNIQUE INDEX `Reaction_utilisateurId_publicationId_key` ON `Reaction`(`utilisateurId`, `publicationId`);

-- CreateIndex
CREATE UNIQUE INDEX `Signalement_utilisateurId_publicationId_key` ON `Signalement`(`utilisateurId`, `publicationId`);
