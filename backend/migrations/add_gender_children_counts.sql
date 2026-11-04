-- Add totalMale, totalFemale, totalChildren fields to service models
-- Excluding women's prayer, youth boys, and youth girls as requested

-- BreakingPrayer: Add totalChildren
ALTER TABLE "BreakingPrayer" ADD COLUMN "totalChildren" INTEGER DEFAULT 0;

-- GospelMinistry: Add totalChildren
ALTER TABLE "GospelMinistry" ADD COLUMN "totalChildren" INTEGER DEFAULT 0;

-- PreparationPrayer: Add totalChildren
ALTER TABLE "PreparationPrayer" ADD COLUMN "totalChildren" INTEGER DEFAULT 0;

-- WatchmanPrayer: Add totalFemale and totalChildren
ALTER TABLE "WatchmanPrayer" ADD COLUMN "totalFemale" INTEGER DEFAULT 0;
ALTER TABLE "WatchmanPrayer" ADD COLUMN "totalChildren" INTEGER DEFAULT 0;

-- PromiseService: Add all three fields
ALTER TABLE "PromiseService" ADD COLUMN "totalMale" INTEGER DEFAULT 0;
ALTER TABLE "PromiseService" ADD COLUMN "totalFemale" INTEGER DEFAULT 0;
ALTER TABLE "PromiseService" ADD COLUMN "totalChildren" INTEGER DEFAULT 0;

-- RevivalPrayerMeeting: Add all three fields
ALTER TABLE "RevivalPrayerMeeting" ADD COLUMN "totalMale" INTEGER DEFAULT 0;
ALTER TABLE "RevivalPrayerMeeting" ADD COLUMN "totalFemale" INTEGER DEFAULT 0;
ALTER TABLE "RevivalPrayerMeeting" ADD COLUMN "totalChildren" INTEGER DEFAULT 0;

-- Service: Add all three fields
ALTER TABLE "Service" ADD COLUMN "totalMale" INTEGER DEFAULT 0;
ALTER TABLE "Service" ADD COLUMN "totalFemale" INTEGER DEFAULT 0;
ALTER TABLE "Service" ADD COLUMN "totalChildren" INTEGER DEFAULT 0;

-- SpecialMeeting: Add all three fields
ALTER TABLE "SpecialMeeting" ADD COLUMN "totalMale" INTEGER DEFAULT 0;
ALTER TABLE "SpecialMeeting" ADD COLUMN "totalFemale" INTEGER DEFAULT 0;
ALTER TABLE "SpecialMeeting" ADD COLUMN "totalChildren" INTEGER DEFAULT 0;

-- SundayMountService: Add all three fields
ALTER TABLE "SundayMountService" ADD COLUMN "totalMale" INTEGER DEFAULT 0;
ALTER TABLE "SundayMountService" ADD COLUMN "totalFemale" INTEGER DEFAULT 0;
ALTER TABLE "SundayMountService" ADD COLUMN "totalChildren" INTEGER DEFAULT 0;

-- VillagePrayerCell: Add all three fields
ALTER TABLE "VillagePrayerCell" ADD COLUMN "totalMale" INTEGER DEFAULT 0;
ALTER TABLE "VillagePrayerCell" ADD COLUMN "totalFemale" INTEGER DEFAULT 0;
ALTER TABLE "VillagePrayerCell" ADD COLUMN "totalChildren" INTEGER DEFAULT 0;

-- VillageService: Add all three fields
ALTER TABLE "VillageService" ADD COLUMN "totalMale" INTEGER DEFAULT 0;
ALTER TABLE "VillageService" ADD COLUMN "totalFemale" INTEGER DEFAULT 0;
ALTER TABLE "VillageService" ADD COLUMN "totalChildren" INTEGER DEFAULT 0;

-- VillageSundaySchool: Add all three fields
ALTER TABLE "VillageSundaySchool" ADD COLUMN "totalMale" INTEGER DEFAULT 0;
ALTER TABLE "VillageSundaySchool" ADD COLUMN "totalFemale" INTEGER DEFAULT 0;
ALTER TABLE "VillageSundaySchool" ADD COLUMN "totalChildren" INTEGER DEFAULT 0;

-- FastingPrayer40Days: Add all three fields
ALTER TABLE "FastingPrayer40Days" ADD COLUMN "totalMale" INTEGER DEFAULT 0;
ALTER TABLE "FastingPrayer40Days" ADD COLUMN "totalFemale" INTEGER DEFAULT 0;
ALTER TABLE "FastingPrayer40Days" ADD COLUMN "totalChildren" INTEGER DEFAULT 0;

-- EventPreparation: Add all three fields
ALTER TABLE "EventPreparation" ADD COLUMN "totalMale" INTEGER DEFAULT 0;
ALTER TABLE "EventPreparation" ADD COLUMN "totalFemale" INTEGER DEFAULT 0;
ALTER TABLE "EventPreparation" ADD COLUMN "totalChildren" INTEGER DEFAULT 0;
