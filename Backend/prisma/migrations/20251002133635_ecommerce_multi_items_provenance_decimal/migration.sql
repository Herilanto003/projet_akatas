/*
  Warnings:

  - You are about to drop the column `produitId` on the `commande` table. All the data in the column will be lost.
  - You are about to drop the column `quantiteUtilisee` on the `produitmatierepremiere` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[produitId,matiereId]` on the table `ProduitMatierePremiere` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `updatedAt` to the `Commande` table without a default value. This is not possible if the table is not empty.
  - Added the required column `utilisateurId` to the `Commande` table without a default value. This is not possible if the table is not empty.
  - Added the required column `fournisseurId` to the `MatierePremiere` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE `commande` DROP FOREIGN KEY `Commande_produitId_fkey`;

-- DropForeignKey
ALTER TABLE `produitmatierepremiere` DROP FOREIGN KEY `ProduitMatierePremiere_produitId_fkey`;

-- DropIndex
DROP INDEX `Commande_produitId_fkey` ON `commande`;

-- DropIndex
DROP INDEX `ProduitMatierePremiere_produitId_fkey` ON `produitmatierepremiere`;

-- AlterTable
ALTER TABLE `caisse` MODIFY `montant` DECIMAL(12, 2) NOT NULL;

-- AlterTable
ALTER TABLE `commande` DROP COLUMN `produitId`,
    ADD COLUMN `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    ADD COLUMN `statut` ENUM('PANIER', 'EN_ATTENTE', 'PAYEE', 'ANNULEE', 'EXPEDIEE', 'LIVREE') NOT NULL DEFAULT 'PANIER',
    ADD COLUMN `totalHT` DECIMAL(12, 2) NOT NULL DEFAULT 0,
    ADD COLUMN `totalTTC` DECIMAL(12, 2) NOT NULL DEFAULT 0,
    ADD COLUMN `updatedAt` DATETIME(3) NOT NULL,
    ADD COLUMN `utilisateurId` INTEGER NOT NULL;

-- AlterTable
ALTER TABLE `fournisseur` MODIFY `contact` VARCHAR(191) NOT NULL DEFAULT '',
    MODIFY `typeProduit` VARCHAR(191) NOT NULL DEFAULT '';

-- AlterTable
ALTER TABLE `matierepremiere` ADD COLUMN `fournisseurId` INTEGER NOT NULL,
    MODIFY `origine` VARCHAR(191) NOT NULL DEFAULT '',
    MODIFY `stock` INTEGER NOT NULL DEFAULT 0,
    MODIFY `dateExpiration` DATETIME(3) NULL;

-- AlterTable
ALTER TABLE `produit` MODIFY `description` VARCHAR(191) NOT NULL DEFAULT '',
    MODIFY `image` VARCHAR(191) NOT NULL DEFAULT '',
    MODIFY `prix` DECIMAL(12, 2) NOT NULL,
    MODIFY `stock` DECIMAL(12, 3) NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE `produitmatierepremiere` DROP COLUMN `quantiteUtilisee`;

-- AlterTable
ALTER TABLE `rendezvous` ALTER COLUMN `updatedAt` DROP DEFAULT;

-- AlterTable
ALTER TABLE `utilisateur` ALTER COLUMN `updatedAt` DROP DEFAULT;

-- CreateTable
CREATE TABLE `CommandeItem` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `commandeId` INTEGER NOT NULL,
    `produitId` INTEGER NOT NULL,
    `quantite` DECIMAL(12, 3) NOT NULL,
    `prixUnitaire` DECIMAL(12, 2) NOT NULL,

    UNIQUE INDEX `CommandeItem_commandeId_produitId_key`(`commandeId`, `produitId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateIndex
CREATE INDEX `Commande_utilisateurId_statut_createdAt_idx` ON `Commande`(`utilisateurId`, `statut`, `createdAt`);

-- CreateIndex
CREATE INDEX `Produit_nomProduit_idx` ON `Produit`(`nomProduit`);

-- CreateIndex
CREATE UNIQUE INDEX `ProduitMatierePremiere_produitId_matiereId_key` ON `ProduitMatierePremiere`(`produitId`, `matiereId`);

-- AddForeignKey
ALTER TABLE `MatierePremiere` ADD CONSTRAINT `MatierePremiere_fournisseurId_fkey` FOREIGN KEY (`fournisseurId`) REFERENCES `Fournisseur`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ProduitMatierePremiere` ADD CONSTRAINT `ProduitMatierePremiere_produitId_fkey` FOREIGN KEY (`produitId`) REFERENCES `Produit`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Commande` ADD CONSTRAINT `Commande_utilisateurId_fkey` FOREIGN KEY (`utilisateurId`) REFERENCES `Utilisateur`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `CommandeItem` ADD CONSTRAINT `CommandeItem_commandeId_fkey` FOREIGN KEY (`commandeId`) REFERENCES `Commande`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `CommandeItem` ADD CONSTRAINT `CommandeItem_produitId_fkey` FOREIGN KEY (`produitId`) REFERENCES `Produit`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
