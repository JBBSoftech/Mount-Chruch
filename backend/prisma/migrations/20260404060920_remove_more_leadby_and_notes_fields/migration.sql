/*
  Warnings:

  - You are about to drop the column `leadBy` on the `BlessingPrayer` table. All the data in the column will be lost.
  - You are about to drop the column `notes` on the `BlessingPrayer` table. All the data in the column will be lost.
  - You are about to drop the column `leadBy` on the `BreakingPrayer` table. All the data in the column will be lost.
  - You are about to drop the column `notes` on the `BreakingPrayer` table. All the data in the column will be lost.
  - You are about to drop the column `leadBy` on the `DiscipleshipPrayer` table. All the data in the column will be lost.
  - You are about to drop the column `notes` on the `DiscipleshipPrayer` table. All the data in the column will be lost.
  - You are about to drop the column `leadBy` on the `GospelMinistry` table. All the data in the column will be lost.
  - You are about to drop the column `notes` on the `GospelMinistry` table. All the data in the column will be lost.
  - You are about to drop the column `leadBy` on the `WatchmanPrayer` table. All the data in the column will be lost.
  - You are about to drop the column `notes` on the `WatchmanPrayer` table. All the data in the column will be lost.
  - You are about to drop the column `leadBy` on the `WomensPrayer` table. All the data in the column will be lost.
  - You are about to drop the column `notes` on the `WomensPrayer` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "BlessingPrayer" DROP COLUMN "leadBy",
DROP COLUMN "notes";

-- AlterTable
ALTER TABLE "BreakingPrayer" DROP COLUMN "leadBy",
DROP COLUMN "notes";

-- AlterTable
ALTER TABLE "DiscipleshipPrayer" DROP COLUMN "leadBy",
DROP COLUMN "notes";

-- AlterTable
ALTER TABLE "GospelMinistry" DROP COLUMN "leadBy",
DROP COLUMN "notes";

-- AlterTable
ALTER TABLE "WatchmanPrayer" DROP COLUMN "leadBy",
DROP COLUMN "notes";

-- AlterTable
ALTER TABLE "WomensPrayer" DROP COLUMN "leadBy",
DROP COLUMN "notes";
