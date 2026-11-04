/*
  Warnings:

  - You are about to drop the column `prayerLeadBy` on the `FastingPrayer40Days` table. All the data in the column will be lost.
  - You are about to drop the column `prayerLeadBy` on the `RevivalPrayerMeeting` table. All the data in the column will be lost.
  - You are about to drop the column `leadBy` on the `VillageSundaySchool` table. All the data in the column will be lost.
  - You are about to drop the column `prayerLeadBy` on the `VisionFastingPrayer` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "FastingPrayer40Days" DROP COLUMN "prayerLeadBy";

-- AlterTable
ALTER TABLE "RevivalPrayerMeeting" DROP COLUMN "prayerLeadBy";

-- AlterTable
ALTER TABLE "VillageSundaySchool" DROP COLUMN "leadBy";

-- AlterTable
ALTER TABLE "VisionFastingPrayer" DROP COLUMN "prayerLeadBy";
