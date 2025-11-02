/*
  Warnings:

  - Added the required column `adresse` to the `Patient` table without a default value. This is not possible if the table is not empty.
  - Added the required column `photo` to the `Patient` table without a default value. This is not possible if the table is not empty.
  - Added the required column `adresse` to the `Practicien` table without a default value. This is not possible if the table is not empty.
  - Added the required column `photo` to the `Practicien` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE `patient` ADD COLUMN `adresse` VARCHAR(191) NOT NULL,
    ADD COLUMN `photo` VARCHAR(191) NOT NULL;

-- AlterTable
ALTER TABLE `practicien` ADD COLUMN `adresse` VARCHAR(191) NOT NULL,
    ADD COLUMN `photo` VARCHAR(191) NOT NULL;
