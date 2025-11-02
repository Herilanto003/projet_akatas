-- AlterTable
ALTER TABLE `commentaire` ADD COLUMN `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    ADD COLUMN `parentId` INTEGER NULL;

-- AddForeignKey
ALTER TABLE `Commentaire` ADD CONSTRAINT `Commentaire_parentId_fkey` FOREIGN KEY (`parentId`) REFERENCES `Commentaire`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
