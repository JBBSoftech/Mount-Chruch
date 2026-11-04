/*
  Warnings:

  - You are about to drop the column `leadBy` on the `CryForRevival` table. All the data in the column will be lost.
  - You are about to drop the column `notes` on the `CryForRevival` table. All the data in the column will be lost.
  - You are about to drop the column `leadBy` on the `MinistersPrayer` table. All the data in the column will be lost.
  - You are about to drop the column `notes` on the `MinistersPrayer` table. All the data in the column will be lost.
  - You are about to drop the column `leadBy` on the `RoundsPrayer` table. All the data in the column will be lost.
  - You are about to drop the column `notes` on the `RoundsPrayer` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "CryForRevival" DROP COLUMN "leadBy",
DROP COLUMN "notes";

-- AlterTable
ALTER TABLE "MinistersPrayer" DROP COLUMN "leadBy",
DROP COLUMN "notes";

-- AlterTable
ALTER TABLE "RoundsPrayer" DROP COLUMN "leadBy",
DROP COLUMN "notes";
