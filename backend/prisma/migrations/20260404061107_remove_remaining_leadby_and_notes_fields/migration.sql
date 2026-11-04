/*
  Warnings:

  - You are about to drop the column `leadBy` on the `BibleStudy` table. All the data in the column will be lost.
  - You are about to drop the column `notes` on the `BibleStudy` table. All the data in the column will be lost.
  - You are about to drop the column `leadBy` on the `CareCell` table. All the data in the column will be lost.
  - You are about to drop the column `notes` on the `CareCell` table. All the data in the column will be lost.
  - You are about to drop the column `leadBy` on the `FastingPrayer` table. All the data in the column will be lost.
  - You are about to drop the column `notes` on the `FastingPrayer` table. All the data in the column will be lost.
  - You are about to drop the column `leadBy` on the `HealingPrayer` table. All the data in the column will be lost.
  - You are about to drop the column `notes` on the `HealingPrayer` table. All the data in the column will be lost.
  - You are about to drop the column `notes` on the `HospitalVisiting` table. All the data in the column will be lost.
  - You are about to drop the column `notes` on the `HouseVisiting` table. All the data in the column will be lost.
  - You are about to drop the column `notes` on the `MissionaryMonthlyReport` table. All the data in the column will be lost.
  - You are about to drop the column `leadBy` on the `PreparationPrayer` table. All the data in the column will be lost.
  - You are about to drop the column `notes` on the `PreparationPrayer` table. All the data in the column will be lost.
  - You are about to drop the column `notes` on the `Visitor` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "BibleStudy" DROP COLUMN "leadBy",
DROP COLUMN "notes";

-- AlterTable
ALTER TABLE "CareCell" DROP COLUMN "leadBy",
DROP COLUMN "notes";

-- AlterTable
ALTER TABLE "FastingPrayer" DROP COLUMN "leadBy",
DROP COLUMN "notes";

-- AlterTable
ALTER TABLE "HealingPrayer" DROP COLUMN "leadBy",
DROP COLUMN "notes";

-- AlterTable
ALTER TABLE "HospitalVisiting" DROP COLUMN "notes";

-- AlterTable
ALTER TABLE "HouseVisiting" DROP COLUMN "notes";

-- AlterTable
ALTER TABLE "MissionaryMonthlyReport" DROP COLUMN "notes";

-- AlterTable
ALTER TABLE "PreparationPrayer" DROP COLUMN "leadBy",
DROP COLUMN "notes";

-- AlterTable
ALTER TABLE "Visitor" DROP COLUMN "notes";
