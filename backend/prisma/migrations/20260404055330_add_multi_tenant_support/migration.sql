-- CreateTable
CREATE TABLE "churches" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "address" TEXT,
    "phone" TEXT,
    "email" TEXT,
    "website" TEXT,
    "logo" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "churches_pkey" PRIMARY KEY ("id")
);

-- Insert default church for existing data
INSERT INTO "churches" ("id", "name", "description", "createdAt", "updatedAt") 
VALUES ('default-church-id', 'Default Church', 'Default church for existing data', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);

-- AlterTable (Add churchId as nullable first)
ALTER TABLE "AttendanceRecord" ADD COLUMN "churchId" TEXT;

-- AlterTable (Add churchId as nullable first)
ALTER TABLE "BabyDedication" ADD COLUMN "churchId" TEXT;

-- AlterTable (Add churchId as nullable first)
ALTER TABLE "BaptismService" ADD COLUMN "churchId" TEXT;

-- AlterTable (Add churchId as nullable first)
ALTER TABLE "BibleStudy" ADD COLUMN "churchId" TEXT;

-- AlterTable (Add churchId as nullable first)
ALTER TABLE "BlessingPrayer" ADD COLUMN "churchId" TEXT;

-- AlterTable (Add churchId as nullable first)
ALTER TABLE "BreakingPrayer" ADD COLUMN "churchId" TEXT;

-- AlterTable (Add churchId as nullable first)
ALTER TABLE "CareCell" ADD COLUMN "churchId" TEXT;

-- AlterTable (Add churchId as nullable first)
ALTER TABLE "ClassGrade" ADD COLUMN "churchId" TEXT;

-- AlterTable (Add churchId as nullable first)
ALTER TABLE "CryForRevival" ADD COLUMN "churchId" TEXT;

-- AlterTable (Add churchId as nullable first)
ALTER TABLE "DiscipleshipPrayer" ADD COLUMN "churchId" TEXT;

-- AlterTable (Add churchId as nullable first)
ALTER TABLE "EventPreparation" ADD COLUMN "churchId" TEXT;

-- AlterTable (Add churchId as nullable first)
ALTER TABLE "Family" ADD COLUMN "churchId" TEXT;

-- AlterTable (Add churchId as nullable first)
ALTER TABLE "FastingPrayer" ADD COLUMN "churchId" TEXT;

-- AlterTable (Add churchId as nullable first)
ALTER TABLE "FastingPrayer40Days" ADD COLUMN "churchId" TEXT;

-- AlterTable (Add churchId as nullable first)
ALTER TABLE "FuneralService" ADD COLUMN "churchId" TEXT;

-- AlterTable (Add churchId as nullable first)
ALTER TABLE "GospelMinistry" ADD COLUMN "churchId" TEXT;

-- AlterTable (Add churchId as nullable first)
ALTER TABLE "HealingPrayer" ADD COLUMN "churchId" TEXT;

-- AlterTable (Add churchId as nullable first)
ALTER TABLE "HospitalVisiting" ADD COLUMN "churchId" TEXT;

-- AlterTable (Add churchId as nullable first)
ALTER TABLE "HouseVisiting" ADD COLUMN "churchId" TEXT;

-- AlterTable (Add churchId as nullable first)
ALTER TABLE "KidsService" ADD COLUMN "churchId" TEXT;

-- AlterTable (Add churchId as nullable first)
ALTER TABLE "MainMinister" ADD COLUMN "churchId" TEXT;

-- AlterTable (Add churchId as nullable first)
ALTER TABLE "MarriageService" ADD COLUMN "churchId" TEXT;

-- AlterTable (Add churchId as nullable first)
ALTER TABLE "Member" ADD COLUMN "churchId" TEXT;

-- AlterTable (Add churchId as nullable first)
ALTER TABLE "MinistersPrayer" ADD COLUMN "churchId" TEXT;

-- AlterTable (Add churchId as nullable first)
ALTER TABLE "Missionary" ADD COLUMN "churchId" TEXT;

-- AlterTable (Add churchId as nullable first)
ALTER TABLE "MorningDevotion" ADD COLUMN "churchId" TEXT;

-- AlterTable (Add churchId as nullable first)
ALTER TABLE "PrayerRoomMinister" ADD COLUMN "churchId" TEXT;

-- AlterTable (Add churchId as nullable first)
ALTER TABLE "PreparationPrayer" ADD COLUMN "churchId" TEXT;

-- AlterTable (Add churchId as nullable first)
ALTER TABLE "PromiseService" ADD COLUMN "churchId" TEXT;

-- AlterTable (Add churchId as nullable first)
ALTER TABLE "RevivalPrayerMeeting" ADD COLUMN "churchId" TEXT;

-- AlterTable (Add churchId as nullable first)
ALTER TABLE "RoundsPrayer" ADD COLUMN "churchId" TEXT;

-- AlterTable (Add churchId as nullable first)
ALTER TABLE "SpecialMeeting" ADD COLUMN "churchId" TEXT;

-- AlterTable (Add churchId as nullable first)
ALTER TABLE "SundayMountService" ADD COLUMN "churchId" TEXT;

-- AlterTable (Add churchId as nullable first)
ALTER TABLE "User" ADD COLUMN "churchId" TEXT;

-- AlterTable (Add churchId as nullable first)
ALTER TABLE "VillagePrayerCell" ADD COLUMN "churchId" TEXT;

-- AlterTable (Add churchId as nullable first)
ALTER TABLE "VillageService" ADD COLUMN "churchId" TEXT;

-- AlterTable (Add churchId as nullable first)
ALTER TABLE "VillageSundaySchool" ADD COLUMN "churchId" TEXT;

-- AlterTable (Add churchId as nullable first)
ALTER TABLE "VisionFastingPrayer" ADD COLUMN "churchId" TEXT;

-- AlterTable (Add churchId as nullable first)
ALTER TABLE "Visitor" ADD COLUMN "churchId" TEXT;

-- AlterTable (Add churchId as nullable first)
ALTER TABLE "WatchmanPrayer" ADD COLUMN "churchId" TEXT;

-- AlterTable (Add churchId as nullable first)
ALTER TABLE "WomensPrayer" ADD COLUMN "churchId" TEXT;

-- AlterTable (Add churchId as nullable first)
ALTER TABLE "YouthBoysMeeting" ADD COLUMN "churchId" TEXT;

-- AlterTable (Add churchId as nullable first)
ALTER TABLE "YouthGirlsMeeting" ADD COLUMN "churchId" TEXT;

-- Update existing records to use default church
UPDATE "AttendanceRecord" SET "churchId" = 'default-church-id' WHERE "churchId" IS NULL;
UPDATE "BabyDedication" SET "churchId" = 'default-church-id' WHERE "churchId" IS NULL;
UPDATE "BaptismService" SET "churchId" = 'default-church-id' WHERE "churchId" IS NULL;
UPDATE "BibleStudy" SET "churchId" = 'default-church-id' WHERE "churchId" IS NULL;
UPDATE "BlessingPrayer" SET "churchId" = 'default-church-id' WHERE "churchId" IS NULL;
UPDATE "BreakingPrayer" SET "churchId" = 'default-church-id' WHERE "churchId" IS NULL;
UPDATE "CareCell" SET "churchId" = 'default-church-id' WHERE "churchId" IS NULL;
UPDATE "ClassGrade" SET "churchId" = 'default-church-id' WHERE "churchId" IS NULL;
UPDATE "CryForRevival" SET "churchId" = 'default-church-id' WHERE "churchId" IS NULL;
UPDATE "DiscipleshipPrayer" SET "churchId" = 'default-church-id' WHERE "churchId" IS NULL;
UPDATE "EventPreparation" SET "churchId" = 'default-church-id' WHERE "churchId" IS NULL;
UPDATE "Family" SET "churchId" = 'default-church-id' WHERE "churchId" IS NULL;
UPDATE "FastingPrayer" SET "churchId" = 'default-church-id' WHERE "churchId" IS NULL;
UPDATE "FastingPrayer40Days" SET "churchId" = 'default-church-id' WHERE "churchId" IS NULL;
UPDATE "FuneralService" SET "churchId" = 'default-church-id' WHERE "churchId" IS NULL;
UPDATE "GospelMinistry" SET "churchId" = 'default-church-id' WHERE "churchId" IS NULL;
UPDATE "HealingPrayer" SET "churchId" = 'default-church-id' WHERE "churchId" IS NULL;
UPDATE "HospitalVisiting" SET "churchId" = 'default-church-id' WHERE "churchId" IS NULL;
UPDATE "HouseVisiting" SET "churchId" = 'default-church-id' WHERE "churchId" IS NULL;
UPDATE "KidsService" SET "churchId" = 'default-church-id' WHERE "churchId" IS NULL;
UPDATE "MainMinister" SET "churchId" = 'default-church-id' WHERE "churchId" IS NULL;
UPDATE "MarriageService" SET "churchId" = 'default-church-id' WHERE "churchId" IS NULL;
UPDATE "Member" SET "churchId" = 'default-church-id' WHERE "churchId" IS NULL;
UPDATE "MinistersPrayer" SET "churchId" = 'default-church-id' WHERE "churchId" IS NULL;
UPDATE "Missionary" SET "churchId" = 'default-church-id' WHERE "churchId" IS NULL;
UPDATE "MorningDevotion" SET "churchId" = 'default-church-id' WHERE "churchId" IS NULL;
UPDATE "PrayerRoomMinister" SET "churchId" = 'default-church-id' WHERE "churchId" IS NULL;
UPDATE "PreparationPrayer" SET "churchId" = 'default-church-id' WHERE "churchId" IS NULL;
UPDATE "PromiseService" SET "churchId" = 'default-church-id' WHERE "churchId" IS NULL;
UPDATE "RevivalPrayerMeeting" SET "churchId" = 'default-church-id' WHERE "churchId" IS NULL;
UPDATE "RoundsPrayer" SET "churchId" = 'default-church-id' WHERE "churchId" IS NULL;
UPDATE "SpecialMeeting" SET "churchId" = 'default-church-id' WHERE "churchId" IS NULL;
UPDATE "SundayMountService" SET "churchId" = 'default-church-id' WHERE "churchId" IS NULL;
UPDATE "User" SET "churchId" = 'default-church-id' WHERE "churchId" IS NULL;
UPDATE "VillagePrayerCell" SET "churchId" = 'default-church-id' WHERE "churchId" IS NULL;
UPDATE "VillageService" SET "churchId" = 'default-church-id' WHERE "churchId" IS NULL;
UPDATE "VillageSundaySchool" SET "churchId" = 'default-church-id' WHERE "churchId" IS NULL;
UPDATE "VisionFastingPrayer" SET "churchId" = 'default-church-id' WHERE "churchId" IS NULL;
UPDATE "Visitor" SET "churchId" = 'default-church-id' WHERE "churchId" IS NULL;
UPDATE "WatchmanPrayer" SET "churchId" = 'default-church-id' WHERE "churchId" IS NULL;
UPDATE "WomensPrayer" SET "churchId" = 'default-church-id' WHERE "churchId" IS NULL;
UPDATE "YouthBoysMeeting" SET "churchId" = 'default-church-id' WHERE "churchId" IS NULL;
UPDATE "YouthGirlsMeeting" SET "churchId" = 'default-church-id' WHERE "churchId" IS NULL;

-- Now make churchId NOT NULL
ALTER TABLE "AttendanceRecord" ALTER COLUMN "churchId" SET NOT NULL;
ALTER TABLE "BabyDedication" ALTER COLUMN "churchId" SET NOT NULL;
ALTER TABLE "BaptismService" ALTER COLUMN "churchId" SET NOT NULL;
ALTER TABLE "BibleStudy" ALTER COLUMN "churchId" SET NOT NULL;
ALTER TABLE "BlessingPrayer" ALTER COLUMN "churchId" SET NOT NULL;
ALTER TABLE "BreakingPrayer" ALTER COLUMN "churchId" SET NOT NULL;
ALTER TABLE "CareCell" ALTER COLUMN "churchId" SET NOT NULL;
ALTER TABLE "ClassGrade" ALTER COLUMN "churchId" SET NOT NULL;
ALTER TABLE "CryForRevival" ALTER COLUMN "churchId" SET NOT NULL;
ALTER TABLE "DiscipleshipPrayer" ALTER COLUMN "churchId" SET NOT NULL;
ALTER TABLE "EventPreparation" ALTER COLUMN "churchId" SET NOT NULL;
ALTER TABLE "Family" ALTER COLUMN "churchId" SET NOT NULL;
ALTER TABLE "FastingPrayer" ALTER COLUMN "churchId" SET NOT NULL;
ALTER TABLE "FastingPrayer40Days" ALTER COLUMN "churchId" SET NOT NULL;
ALTER TABLE "FuneralService" ALTER COLUMN "churchId" SET NOT NULL;
ALTER TABLE "GospelMinistry" ALTER COLUMN "churchId" SET NOT NULL;
ALTER TABLE "HealingPrayer" ALTER COLUMN "churchId" SET NOT NULL;
ALTER TABLE "HospitalVisiting" ALTER COLUMN "churchId" SET NOT NULL;
ALTER TABLE "HouseVisiting" ALTER COLUMN "churchId" SET NOT NULL;
ALTER TABLE "KidsService" ALTER COLUMN "churchId" SET NOT NULL;
ALTER TABLE "MainMinister" ALTER COLUMN "churchId" SET NOT NULL;
ALTER TABLE "MarriageService" ALTER COLUMN "churchId" SET NOT NULL;
ALTER TABLE "Member" ALTER COLUMN "churchId" SET NOT NULL;
ALTER TABLE "MinistersPrayer" ALTER COLUMN "churchId" SET NOT NULL;
ALTER TABLE "Missionary" ALTER COLUMN "churchId" SET NOT NULL;
ALTER TABLE "MorningDevotion" ALTER COLUMN "churchId" SET NOT NULL;
ALTER TABLE "PrayerRoomMinister" ALTER COLUMN "churchId" SET NOT NULL;
ALTER TABLE "PreparationPrayer" ALTER COLUMN "churchId" SET NOT NULL;
ALTER TABLE "PromiseService" ALTER COLUMN "churchId" SET NOT NULL;
ALTER TABLE "RevivalPrayerMeeting" ALTER COLUMN "churchId" SET NOT NULL;
ALTER TABLE "RoundsPrayer" ALTER COLUMN "churchId" SET NOT NULL;
ALTER TABLE "SpecialMeeting" ALTER COLUMN "churchId" SET NOT NULL;
ALTER TABLE "SundayMountService" ALTER COLUMN "churchId" SET NOT NULL;
ALTER TABLE "User" ALTER COLUMN "churchId" SET NOT NULL;
ALTER TABLE "VillagePrayerCell" ALTER COLUMN "churchId" SET NOT NULL;
ALTER TABLE "VillageService" ALTER COLUMN "churchId" SET NOT NULL;
ALTER TABLE "VillageSundaySchool" ALTER COLUMN "churchId" SET NOT NULL;
ALTER TABLE "VisionFastingPrayer" ALTER COLUMN "churchId" SET NOT NULL;
ALTER TABLE "Visitor" ALTER COLUMN "churchId" SET NOT NULL;
ALTER TABLE "WatchmanPrayer" ALTER COLUMN "churchId" SET NOT NULL;
ALTER TABLE "WomensPrayer" ALTER COLUMN "churchId" SET NOT NULL;
ALTER TABLE "YouthBoysMeeting" ALTER COLUMN "churchId" SET NOT NULL;
ALTER TABLE "YouthGirlsMeeting" ALTER COLUMN "churchId" SET NOT NULL;

-- AddForeignKey
ALTER TABLE "User" ADD CONSTRAINT "User_churchId_fkey" FOREIGN KEY ("churchId") REFERENCES "churches"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Family" ADD CONSTRAINT "Family_churchId_fkey" FOREIGN KEY ("churchId") REFERENCES "churches"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Member" ADD CONSTRAINT "Member_churchId_fkey" FOREIGN KEY ("churchId") REFERENCES "churches"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ClassGrade" ADD CONSTRAINT "ClassGrade_churchId_fkey" FOREIGN KEY ("churchId") REFERENCES "churches"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AttendanceRecord" ADD CONSTRAINT "AttendanceRecord_churchId_fkey" FOREIGN KEY ("churchId") REFERENCES "churches"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SundayMountService" ADD CONSTRAINT "SundayMountService_churchId_fkey" FOREIGN KEY ("churchId") REFERENCES "churches"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "KidsService" ADD CONSTRAINT "KidsService_churchId_fkey" FOREIGN KEY ("churchId") REFERENCES "churches"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "YouthBoysMeeting" ADD CONSTRAINT "YouthBoysMeeting_churchId_fkey" FOREIGN KEY ("churchId") REFERENCES "churches"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "YouthGirlsMeeting" ADD CONSTRAINT "YouthGirlsMeeting_churchId_fkey" FOREIGN KEY ("churchId") REFERENCES "churches"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VillageSundaySchool" ADD CONSTRAINT "VillageSundaySchool_churchId_fkey" FOREIGN KEY ("churchId") REFERENCES "churches"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VillagePrayerCell" ADD CONSTRAINT "VillagePrayerCell_churchId_fkey" FOREIGN KEY ("churchId") REFERENCES "churches"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VillageService" ADD CONSTRAINT "VillageService_churchId_fkey" FOREIGN KEY ("churchId") REFERENCES "churches"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PromiseService" ADD CONSTRAINT "PromiseService_churchId_fkey" FOREIGN KEY ("churchId") REFERENCES "churches"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BabyDedication" ADD CONSTRAINT "BabyDedication_churchId_fkey" FOREIGN KEY ("churchId") REFERENCES "churches"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BaptismService" ADD CONSTRAINT "BaptismService_churchId_fkey" FOREIGN KEY ("churchId") REFERENCES "churches"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MarriageService" ADD CONSTRAINT "MarriageService_churchId_fkey" FOREIGN KEY ("churchId") REFERENCES "churches"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SpecialMeeting" ADD CONSTRAINT "SpecialMeeting_churchId_fkey" FOREIGN KEY ("churchId") REFERENCES "churches"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VisionFastingPrayer" ADD CONSTRAINT "VisionFastingPrayer_churchId_fkey" FOREIGN KEY ("churchId") REFERENCES "churches"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RevivalPrayerMeeting" ADD CONSTRAINT "RevivalPrayerMeeting_churchId_fkey" FOREIGN KEY ("churchId") REFERENCES "churches"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FastingPrayer40Days" ADD CONSTRAINT "FastingPrayer40Days_churchId_fkey" FOREIGN KEY ("churchId") REFERENCES "churches"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FuneralService" ADD CONSTRAINT "FuneralService_churchId_fkey" FOREIGN KEY ("churchId") REFERENCES "churches"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EventPreparation" ADD CONSTRAINT "EventPreparation_churchId_fkey" FOREIGN KEY ("churchId") REFERENCES "churches"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Visitor" ADD CONSTRAINT "Visitor_churchId_fkey" FOREIGN KEY ("churchId") REFERENCES "churches"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MorningDevotion" ADD CONSTRAINT "MorningDevotion_churchId_fkey" FOREIGN KEY ("churchId") REFERENCES "churches"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CryForRevival" ADD CONSTRAINT "CryForRevival_churchId_fkey" FOREIGN KEY ("churchId") REFERENCES "churches"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RoundsPrayer" ADD CONSTRAINT "RoundsPrayer_churchId_fkey" FOREIGN KEY ("churchId") REFERENCES "churches"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MinistersPrayer" ADD CONSTRAINT "MinistersPrayer_churchId_fkey" FOREIGN KEY ("churchId") REFERENCES "churches"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BlessingPrayer" ADD CONSTRAINT "BlessingPrayer_churchId_fkey" FOREIGN KEY ("churchId") REFERENCES "churches"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WatchmanPrayer" ADD CONSTRAINT "WatchmanPrayer_churchId_fkey" FOREIGN KEY ("churchId") REFERENCES "churches"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WomensPrayer" ADD CONSTRAINT "WomensPrayer_churchId_fkey" FOREIGN KEY ("churchId") REFERENCES "churches"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DiscipleshipPrayer" ADD CONSTRAINT "DiscipleshipPrayer_churchId_fkey" FOREIGN KEY ("churchId") REFERENCES "churches"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BreakingPrayer" ADD CONSTRAINT "BreakingPrayer_churchId_fkey" FOREIGN KEY ("churchId") REFERENCES "churches"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GospelMinistry" ADD CONSTRAINT "GospelMinistry_churchId_fkey" FOREIGN KEY ("churchId") REFERENCES "churches"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BibleStudy" ADD CONSTRAINT "BibleStudy_churchId_fkey" FOREIGN KEY ("churchId") REFERENCES "churches"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FastingPrayer" ADD CONSTRAINT "FastingPrayer_churchId_fkey" FOREIGN KEY ("churchId") REFERENCES "churches"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HealingPrayer" ADD CONSTRAINT "HealingPrayer_churchId_fkey" FOREIGN KEY ("churchId") REFERENCES "churches"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PreparationPrayer" ADD CONSTRAINT "PreparationPrayer_churchId_fkey" FOREIGN KEY ("churchId") REFERENCES "churches"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CareCell" ADD CONSTRAINT "CareCell_churchId_fkey" FOREIGN KEY ("churchId") REFERENCES "churches"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HouseVisiting" ADD CONSTRAINT "HouseVisiting_churchId_fkey" FOREIGN KEY ("churchId") REFERENCES "churches"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HospitalVisiting" ADD CONSTRAINT "HospitalVisiting_churchId_fkey" FOREIGN KEY ("churchId") REFERENCES "churches"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MainMinister" ADD CONSTRAINT "MainMinister_churchId_fkey" FOREIGN KEY ("churchId") REFERENCES "churches"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PrayerRoomMinister" ADD CONSTRAINT "PrayerRoomMinister_churchId_fkey" FOREIGN KEY ("churchId") REFERENCES "churches"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Missionary" ADD CONSTRAINT "Missionary_churchId_fkey" FOREIGN KEY ("churchId") REFERENCES "churches"("id") ON DELETE CASCADE ON UPDATE CASCADE;
