/*
  Warnings:

  - You are about to drop the column `leadBy` on the `MorningDevotion` table. All the data in the column will be lost.
  - You are about to drop the column `notes` on the `MorningDevotion` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "MorningDevotion" DROP COLUMN "leadBy",
DROP COLUMN "notes";
