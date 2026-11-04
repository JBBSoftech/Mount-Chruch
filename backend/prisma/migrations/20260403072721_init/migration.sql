-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('ADMIN', 'STAFF', 'VIEWER');

-- CreateEnum
CREATE TYPE "MemberType" AS ENUM ('REGULAR', 'SPECIAL', 'GUEST');

-- CreateEnum
CREATE TYPE "Gender" AS ENUM ('MALE', 'FEMALE');

-- CreateEnum
CREATE TYPE "MemberStatus" AS ENUM ('MARRIED', 'CHILDREN', 'YOUTH', 'BABY');

-- CreateEnum
CREATE TYPE "OccupationType" AS ENUM ('BUSINESS', 'WORK', 'STUDENT', 'HOMEMAKER', 'OTHER');

-- CreateEnum
CREATE TYPE "WorkStatus" AS ENUM ('FULL_TIME', 'PART_TIME', 'SELF_EMPLOYED', 'UNEMPLOYED', 'RETIRED');

-- CreateEnum
CREATE TYPE "ServiceType" AS ENUM ('SUNDAY_MOUNT', 'SUNDAY_KIDS', 'SUNDAY_YOUTH_BOYS', 'SUNDAY_YOUTH_GIRLS', 'VILLAGE_SUNDAY_SCHOOL', 'VILLAGE_PRAYER_CELL', 'VILLAGE_SERVICE', 'PROMISE_SERVICE', 'BABY_DEDICATION', 'BAPTISM', 'MARRIAGE', 'SPECIAL_MEETING', 'VISION_FASTING', 'REVIVAL_PRAYER', 'FASTING_40DAYS', 'FUNERAL', 'EVENT_PREP');

-- CreateEnum
CREATE TYPE "EventStatus" AS ENUM ('PENDING', 'IN_PROGRESS', 'DONE');

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "password" TEXT NOT NULL,
    "role" "UserRole" NOT NULL DEFAULT 'STAFF',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Family" (
    "id" TEXT NOT NULL,
    "familyIdNo" TEXT NOT NULL,
    "headName" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Family_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Member" (
    "id" TEXT NOT NULL,
    "familyId" TEXT NOT NULL,
    "memberType" "MemberType" NOT NULL DEFAULT 'REGULAR',
    "firstName" TEXT NOT NULL,
    "lastName" TEXT NOT NULL,
    "relationship" TEXT NOT NULL,
    "gender" "Gender" NOT NULL,
    "status" "MemberStatus" NOT NULL,
    "dob" TIMESTAMP(3),
    "dateOfWedding" TIMESTAMP(3),
    "dateOfBaptism" TIMESTAMP(3),
    "contactNo" TEXT,
    "whatsappNo" TEXT,
    "doorNo" TEXT,
    "buildingName" TEXT,
    "street" TEXT,
    "area" TEXT,
    "areaCode" TEXT,
    "taluk" TEXT,
    "pincode" TEXT,
    "educationDetail" TEXT,
    "stdDegree" TEXT,
    "passYear" TEXT,
    "occupation" "OccupationType",
    "businessProfession" TEXT,
    "jobTitle" TEXT,
    "companyName" TEXT,
    "officeAddress" TEXT,
    "workStatus" "WorkStatus",
    "photo" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Member_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ClassGrade" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "gradeOrder" INTEGER NOT NULL,
    "teacher" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ClassGrade_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AttendanceRecord" (
    "id" TEXT NOT NULL,
    "memberId" TEXT NOT NULL,
    "serviceType" "ServiceType" NOT NULL,
    "serviceId" TEXT NOT NULL,
    "present" BOOLEAN NOT NULL DEFAULT true,
    "date" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AttendanceRecord_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SundayMountService" (
    "id" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "serviceNumber" TEXT NOT NULL,
    "song" TEXT,
    "worship" TEXT,
    "prayer" TEXT,
    "bibleReading" TEXT,
    "biblePortion" TEXT,
    "offeringSong" TEXT,
    "communionService" BOOLEAN NOT NULL DEFAULT false,
    "message" TEXT,
    "messageHeading" TEXT,
    "closingPrayer" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SundayMountService_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "KidsService" (
    "id" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "prayer" TEXT,
    "song" TEXT,
    "memoryVerse" TEXT,
    "story" TEXT,
    "total" INTEGER,
    "snacks" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "KidsService_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "YouthBoysMeeting" (
    "id" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "prayer" TEXT,
    "song" TEXT,
    "sharing" TEXT,
    "total" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "YouthBoysMeeting_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "YouthGirlsMeeting" (
    "id" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "prayer" TEXT,
    "song" TEXT,
    "sharing" TEXT,
    "total" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "YouthGirlsMeeting_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VillageSundaySchool" (
    "id" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "village" TEXT NOT NULL,
    "leadBy" TEXT,
    "total" INTEGER,
    "snacks" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "VillageSundaySchool_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VillagePrayerCell" (
    "id" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "village" TEXT NOT NULL,
    "songAndWorship" TEXT,
    "prayer" TEXT,
    "biblePortion" TEXT,
    "message" TEXT,
    "messageHeading" TEXT,
    "total" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "VillagePrayerCell_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VillageService" (
    "id" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "village" TEXT NOT NULL,
    "songAndWorship" TEXT,
    "prayer" TEXT,
    "bibleReading" TEXT,
    "biblePortion" TEXT,
    "offering" TEXT,
    "message" TEXT,
    "messageHeading" TEXT,
    "total" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "VillageService_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PromiseService" (
    "id" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "song" TEXT,
    "worship" TEXT,
    "prayer" TEXT,
    "message" TEXT,
    "promiseWord" TEXT,
    "offering" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PromiseService_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BabyDedication" (
    "id" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "isMember" BOOLEAN NOT NULL DEFAULT true,
    "memberId" TEXT,
    "babyName" TEXT NOT NULL,
    "fatherName" TEXT NOT NULL,
    "motherName" TEXT NOT NULL,
    "dob" TIMESTAMP(3) NOT NULL,
    "address" TEXT,
    "givenBy" TEXT,
    "churchPlace" TEXT,
    "photo" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BabyDedication_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BaptismService" (
    "id" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "isMember" BOOLEAN NOT NULL DEFAULT true,
    "memberId" TEXT,
    "name" TEXT NOT NULL,
    "fatherName" TEXT,
    "dob" TIMESTAMP(3),
    "address" TEXT,
    "givenBy" TEXT,
    "churchPlace" TEXT,
    "photo" TEXT,
    "witness" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BaptismService_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MarriageService" (
    "id" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "groomIsMember" BOOLEAN NOT NULL DEFAULT true,
    "groomMemberId" TEXT,
    "groomName" TEXT NOT NULL,
    "groomFatherName" TEXT,
    "groomAddress" TEXT,
    "groomDob" TIMESTAMP(3),
    "groomEducation" TEXT,
    "groomPhone" TEXT,
    "groomWork" TEXT,
    "groomWitnessName" TEXT,
    "groomWitnessAddress" TEXT,
    "brideIsMember" BOOLEAN NOT NULL DEFAULT true,
    "brideMemberId" TEXT,
    "brideName" TEXT NOT NULL,
    "brideFatherName" TEXT,
    "brideAddress" TEXT,
    "brideDob" TIMESTAMP(3),
    "brideEducation" TEXT,
    "bridePhone" TEXT,
    "brideWork" TEXT,
    "brideWitnessName" TEXT,
    "brideWitnessAddress" TEXT,
    "whoConducuted" TEXT,
    "marriagePlace" TEXT,
    "groomBridePhoto" TEXT,
    "groomAadhar" TEXT,
    "brideAadhar" TEXT,
    "groomTcXerox" TEXT,
    "brideTcXerox" TEXT,
    "groomBaptismCert" TEXT,
    "brideBaptismCert" TEXT,
    "groomRationCard" TEXT,
    "brideRationCard" TEXT,
    "groomWitnessAadhar" TEXT,
    "brideWitnessAadhar" TEXT,
    "attachedFiles" TEXT[],
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MarriageService_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SpecialMeeting" (
    "id" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "song" TEXT,
    "worship" TEXT,
    "prayer" TEXT,
    "offeringSong" TEXT,
    "message" TEXT,
    "messageVerse" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SpecialMeeting_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VisionFastingPrayer" (
    "id" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "song" TEXT,
    "worship" TEXT,
    "prayer" TEXT,
    "prayerLeadBy" TEXT,
    "message" TEXT,
    "messageHeading" TEXT,
    "total" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "VisionFastingPrayer_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RevivalPrayerMeeting" (
    "id" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "song" TEXT,
    "worship" TEXT,
    "prayer" TEXT,
    "prayerLeadBy" TEXT,
    "message" TEXT,
    "messageHeading" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "RevivalPrayerMeeting_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FastingPrayer40Days" (
    "id" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "song" TEXT,
    "worship" TEXT,
    "prayer" TEXT,
    "prayerLeadBy" TEXT,
    "message" TEXT,
    "messageHeading" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FastingPrayer40Days_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FuneralService" (
    "id" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "isMember" BOOLEAN NOT NULL DEFAULT true,
    "memberId" TEXT,
    "name" TEXT NOT NULL,
    "address" TEXT,
    "dateOfDeath" TIMESTAMP(3),
    "song" TEXT,
    "worship" TEXT,
    "message" TEXT,
    "churchPlace" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FuneralService_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EventPreparation" (
    "id" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "event" TEXT NOT NULL,
    "assignee" TEXT,
    "action" TEXT,
    "status" "EventStatus" NOT NULL DEFAULT 'PENDING',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "EventPreparation_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE UNIQUE INDEX "Family_familyIdNo_key" ON "Family"("familyIdNo");

-- AddForeignKey
ALTER TABLE "Member" ADD CONSTRAINT "Member_familyId_fkey" FOREIGN KEY ("familyId") REFERENCES "Family"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AttendanceRecord" ADD CONSTRAINT "AttendanceRecord_memberId_fkey" FOREIGN KEY ("memberId") REFERENCES "Member"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BabyDedication" ADD CONSTRAINT "BabyDedication_memberId_fkey" FOREIGN KEY ("memberId") REFERENCES "Member"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BaptismService" ADD CONSTRAINT "BaptismService_memberId_fkey" FOREIGN KEY ("memberId") REFERENCES "Member"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MarriageService" ADD CONSTRAINT "MarriageService_groomMemberId_fkey" FOREIGN KEY ("groomMemberId") REFERENCES "Member"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MarriageService" ADD CONSTRAINT "MarriageService_brideMemberId_fkey" FOREIGN KEY ("brideMemberId") REFERENCES "Member"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FuneralService" ADD CONSTRAINT "FuneralService_memberId_fkey" FOREIGN KEY ("memberId") REFERENCES "Member"("id") ON DELETE SET NULL ON UPDATE CASCADE;
