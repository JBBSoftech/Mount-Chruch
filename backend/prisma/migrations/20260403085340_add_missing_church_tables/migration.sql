-- CreateEnum
CREATE TYPE "VisitorFollowUpStatus" AS ENUM ('PENDING', 'CONTACTED', 'JOINED', 'NOT_INTERESTED');

-- CreateEnum
CREATE TYPE "MaritalStatus" AS ENUM ('SINGLE', 'MARRIED', 'WIDOWED', 'DIVORCED');

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "UserRole" ADD VALUE 'ORGANIZER';
ALTER TYPE "UserRole" ADD VALUE 'USER';

-- CreateTable
CREATE TABLE "Visitor" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "contactNo" TEXT,
    "address" TEXT,
    "visitedDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "visitPurpose" TEXT,
    "invitedBy" TEXT,
    "followUpStatus" "VisitorFollowUpStatus" NOT NULL DEFAULT 'PENDING',
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Visitor_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MorningDevotion" (
    "id" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "song" TEXT,
    "worship" TEXT,
    "prayer" TEXT,
    "bibleReading" TEXT,
    "biblePortion" TEXT,
    "meditation" TEXT,
    "leadBy" TEXT,
    "totalMale" INTEGER DEFAULT 0,
    "totalFemale" INTEGER DEFAULT 0,
    "totalChildren" INTEGER DEFAULT 0,
    "total" INTEGER DEFAULT 0,
    "nonMemberCount" INTEGER DEFAULT 0,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MorningDevotion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CryForRevival" (
    "id" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "song" TEXT,
    "worship" TEXT,
    "prayer" TEXT,
    "bibleMeditation" TEXT,
    "leadBy" TEXT,
    "totalMale" INTEGER DEFAULT 0,
    "totalFemale" INTEGER DEFAULT 0,
    "totalChildren" INTEGER DEFAULT 0,
    "total" INTEGER DEFAULT 0,
    "nonMemberCount" INTEGER DEFAULT 0,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CryForRevival_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RoundsPrayer" (
    "id" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "whichArea" TEXT,
    "prayer" TEXT,
    "leadBy" TEXT,
    "totalMale" INTEGER DEFAULT 0,
    "nonMemberCount" INTEGER DEFAULT 0,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "RoundsPrayer_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MinistersPrayer" (
    "id" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "song" TEXT,
    "worship" TEXT,
    "prayer" TEXT,
    "bibleMeditation" TEXT,
    "leadBy" TEXT,
    "nonMemberCount" INTEGER DEFAULT 0,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MinistersPrayer_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MinistersPrayerAttendance" (
    "id" TEXT NOT NULL,
    "ministersPrayerId" TEXT NOT NULL,
    "memberId" TEXT,
    "isMember" BOOLEAN NOT NULL DEFAULT true,
    "ministerName" TEXT,
    "present" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MinistersPrayerAttendance_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BlessingPrayer" (
    "id" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "song" TEXT,
    "worship" TEXT,
    "prayer" TEXT,
    "message" TEXT,
    "messageHeading" TEXT,
    "leadBy" TEXT,
    "totalMale" INTEGER DEFAULT 0,
    "totalFemale" INTEGER DEFAULT 0,
    "totalChildren" INTEGER DEFAULT 0,
    "total" INTEGER DEFAULT 0,
    "nonMemberCount" INTEGER DEFAULT 0,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BlessingPrayer_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WatchmanPrayer" (
    "id" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "song" TEXT,
    "worship" TEXT,
    "prayer" TEXT,
    "leadBy" TEXT,
    "totalMale" INTEGER DEFAULT 0,
    "nonMemberCount" INTEGER DEFAULT 0,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "WatchmanPrayer_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WomensPrayer" (
    "id" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "song" TEXT,
    "worship" TEXT,
    "bibleReading" TEXT,
    "prayer" TEXT,
    "message" TEXT,
    "messageHeading" TEXT,
    "leadBy" TEXT,
    "totalFemale" INTEGER DEFAULT 0,
    "nonMemberCount" INTEGER DEFAULT 0,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "WomensPrayer_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DiscipleshipPrayer" (
    "id" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "song" TEXT,
    "worship" TEXT,
    "prayer" TEXT,
    "bibleMeditation" TEXT,
    "leadBy" TEXT,
    "totalMale" INTEGER DEFAULT 0,
    "totalFemale" INTEGER DEFAULT 0,
    "totalChildren" INTEGER DEFAULT 0,
    "total" INTEGER DEFAULT 0,
    "nonMemberCount" INTEGER DEFAULT 0,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DiscipleshipPrayer_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BreakingPrayer" (
    "id" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "song" TEXT,
    "worship" TEXT,
    "prayer" TEXT,
    "leadBy" TEXT,
    "totalMale" INTEGER DEFAULT 0,
    "totalFemale" INTEGER DEFAULT 0,
    "total" INTEGER DEFAULT 0,
    "nonMemberCount" INTEGER DEFAULT 0,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BreakingPrayer_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GospelMinistry" (
    "id" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "whichArea" TEXT,
    "trackGiven" TEXT,
    "leadBy" TEXT,
    "totalMale" INTEGER DEFAULT 0,
    "totalFemale" INTEGER DEFAULT 0,
    "total" INTEGER DEFAULT 0,
    "nonMemberCount" INTEGER DEFAULT 0,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "GospelMinistry_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BibleStudy" (
    "id" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "song" TEXT,
    "worship" TEXT,
    "prayer" TEXT,
    "message" TEXT,
    "messageHeading" TEXT,
    "leadBy" TEXT,
    "totalMale" INTEGER DEFAULT 0,
    "totalFemale" INTEGER DEFAULT 0,
    "totalChildren" INTEGER DEFAULT 0,
    "total" INTEGER DEFAULT 0,
    "nonMemberCount" INTEGER DEFAULT 0,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BibleStudy_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FastingPrayer" (
    "id" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "song" TEXT,
    "worship" TEXT,
    "prayer" TEXT,
    "message" TEXT,
    "messageHeading" TEXT,
    "leadBy" TEXT,
    "totalMale" INTEGER DEFAULT 0,
    "totalFemale" INTEGER DEFAULT 0,
    "totalChildren" INTEGER DEFAULT 0,
    "total" INTEGER DEFAULT 0,
    "nonMemberCount" INTEGER DEFAULT 0,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FastingPrayer_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "HealingPrayer" (
    "id" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "song" TEXT,
    "worship" TEXT,
    "prayer" TEXT,
    "message" TEXT,
    "messageHeading" TEXT,
    "leadBy" TEXT,
    "totalMale" INTEGER DEFAULT 0,
    "totalFemale" INTEGER DEFAULT 0,
    "totalChildren" INTEGER DEFAULT 0,
    "total" INTEGER DEFAULT 0,
    "nonMemberCount" INTEGER DEFAULT 0,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "HealingPrayer_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PreparationPrayer" (
    "id" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "song" TEXT,
    "worship" TEXT,
    "prayer" TEXT,
    "leadBy" TEXT,
    "totalMale" INTEGER DEFAULT 0,
    "totalFemale" INTEGER DEFAULT 0,
    "total" INTEGER DEFAULT 0,
    "nonMemberCount" INTEGER DEFAULT 0,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PreparationPrayer_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CareCell" (
    "id" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "area" TEXT,
    "believerName" TEXT,
    "song" TEXT,
    "worship" TEXT,
    "prayer" TEXT,
    "message" TEXT,
    "messageHeading" TEXT,
    "leadBy" TEXT,
    "nonBelievers" INTEGER DEFAULT 0,
    "totalMale" INTEGER DEFAULT 0,
    "totalFemale" INTEGER DEFAULT 0,
    "totalChildren" INTEGER DEFAULT 0,
    "total" INTEGER DEFAULT 0,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CareCell_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "HouseVisiting" (
    "id" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "time" TIME,
    "name" TEXT,
    "area" TEXT,
    "whoWent" TEXT,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "HouseVisiting_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "HospitalVisiting" (
    "id" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "time" TIME,
    "patientName" TEXT,
    "hospitalName" TEXT,
    "whoWent" TEXT,
    "problem" TEXT,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "HospitalVisiting_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MainMinister" (
    "id" TEXT NOT NULL,
    "isMember" BOOLEAN NOT NULL DEFAULT true,
    "memberId" TEXT,
    "ministerName" TEXT NOT NULL,
    "designation" TEXT,
    "phone" TEXT,
    "email" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MainMinister_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MainMinisterAttendance" (
    "id" TEXT NOT NULL,
    "ministerId" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "present" BOOLEAN NOT NULL DEFAULT true,
    "absentReason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MainMinisterAttendance_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PrayerRoomMinister" (
    "id" TEXT NOT NULL,
    "isMember" BOOLEAN NOT NULL DEFAULT true,
    "memberId" TEXT,
    "ministerName" TEXT NOT NULL,
    "designation" TEXT,
    "phone" TEXT,
    "email" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PrayerRoomMinister_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PrayerRoomMinisterAttendance" (
    "id" TEXT NOT NULL,
    "ministerId" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "present" BOOLEAN NOT NULL DEFAULT true,
    "absentReason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PrayerRoomMinisterAttendance_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Missionary" (
    "id" TEXT NOT NULL,
    "state" TEXT,
    "field" TEXT,
    "name" TEXT NOT NULL,
    "fatherName" TEXT,
    "gender" "Gender",
    "dob" TIMESTAMP(3),
    "bloodGroup" TEXT,
    "maritalStatus" "MaritalStatus",
    "yearsOfMinistry" INTEGER,
    "address" TEXT,
    "city" TEXT,
    "pincode" TEXT,
    "phone" TEXT,
    "whatsapp" TEXT,
    "email" TEXT,
    "panNo" TEXT,
    "aadharNo" TEXT,
    "familyPhoto" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Missionary_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MissionarySpouse" (
    "id" TEXT NOT NULL,
    "missionaryId" TEXT NOT NULL,
    "spouseName" TEXT,
    "dob" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MissionarySpouse_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MissionaryChild" (
    "id" TEXT NOT NULL,
    "missionaryId" TEXT NOT NULL,
    "childName" TEXT,
    "dob" TIMESTAMP(3),
    "study" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MissionaryChild_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MissionaryMonthlyReport" (
    "id" TEXT NOT NULL,
    "missionaryId" TEXT NOT NULL,
    "reportMonth" TIMESTAMP(3) NOT NULL,
    "sponsorName" TEXT,
    "sponsorIsMember" BOOLEAN NOT NULL DEFAULT true,
    "sponsorMemberId" TEXT,
    "givenAmount" DECIMAL(12,2),
    "missionaryAcNo" TEXT,
    "acName" TEXT,
    "ifscCode" TEXT,
    "transferAmount" DECIMAL(12,2),
    "reportFile" TEXT,
    "reportReceived" BOOLEAN NOT NULL DEFAULT false,
    "receivedDate" TIMESTAMP(3),
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MissionaryMonthlyReport_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "MainMinisterAttendance_ministerId_date_key" ON "MainMinisterAttendance"("ministerId", "date");

-- CreateIndex
CREATE UNIQUE INDEX "PrayerRoomMinisterAttendance_ministerId_date_key" ON "PrayerRoomMinisterAttendance"("ministerId", "date");

-- CreateIndex
CREATE UNIQUE INDEX "MissionarySpouse_missionaryId_key" ON "MissionarySpouse"("missionaryId");

-- CreateIndex
CREATE UNIQUE INDEX "MissionaryMonthlyReport_missionaryId_reportMonth_key" ON "MissionaryMonthlyReport"("missionaryId", "reportMonth");

-- AddForeignKey
ALTER TABLE "MinistersPrayerAttendance" ADD CONSTRAINT "MinistersPrayerAttendance_ministersPrayerId_fkey" FOREIGN KEY ("ministersPrayerId") REFERENCES "MinistersPrayer"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MinistersPrayerAttendance" ADD CONSTRAINT "MinistersPrayerAttendance_memberId_fkey" FOREIGN KEY ("memberId") REFERENCES "Member"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MainMinister" ADD CONSTRAINT "MainMinister_memberId_fkey" FOREIGN KEY ("memberId") REFERENCES "Member"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MainMinisterAttendance" ADD CONSTRAINT "MainMinisterAttendance_ministerId_fkey" FOREIGN KEY ("ministerId") REFERENCES "MainMinister"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PrayerRoomMinister" ADD CONSTRAINT "PrayerRoomMinister_memberId_fkey" FOREIGN KEY ("memberId") REFERENCES "Member"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PrayerRoomMinisterAttendance" ADD CONSTRAINT "PrayerRoomMinisterAttendance_ministerId_fkey" FOREIGN KEY ("ministerId") REFERENCES "PrayerRoomMinister"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MissionarySpouse" ADD CONSTRAINT "MissionarySpouse_missionaryId_fkey" FOREIGN KEY ("missionaryId") REFERENCES "Missionary"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MissionaryChild" ADD CONSTRAINT "MissionaryChild_missionaryId_fkey" FOREIGN KEY ("missionaryId") REFERENCES "Missionary"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MissionaryMonthlyReport" ADD CONSTRAINT "MissionaryMonthlyReport_missionaryId_fkey" FOREIGN KEY ("missionaryId") REFERENCES "Missionary"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MissionaryMonthlyReport" ADD CONSTRAINT "MissionaryMonthlyReport_sponsorMemberId_fkey" FOREIGN KEY ("sponsorMemberId") REFERENCES "Member"("id") ON DELETE SET NULL ON UPDATE CASCADE;
