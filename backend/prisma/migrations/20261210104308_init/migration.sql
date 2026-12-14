-- CreateEnum
CREATE TYPE "EventStatus" AS ENUM ('PENDING', 'IN_PROGRESS', 'DONE');

-- CreateEnum
CREATE TYPE "Gender" AS ENUM ('MALE', 'FEMALE');

-- CreateEnum
CREATE TYPE "MaritalStatus" AS ENUM ('SINGLE', 'MARRIED', 'WIDOWED', 'DIVORCED');

-- CreateEnum
CREATE TYPE "MemberStatus" AS ENUM ('MARRIED', 'CHILDREN', 'YOUTH', 'BABY', 'WIDOW', 'DIVORCED');

-- CreateEnum
CREATE TYPE "MemberType" AS ENUM ('REGULAR', 'SPECIAL', 'GUEST');

-- CreateEnum
CREATE TYPE "OccupationType" AS ENUM ('BUSINESS', 'WORK', 'STUDENT', 'DROPOUT', 'HOMEMAKER', 'UNEMPLOYED', 'OTHER');

-- CreateEnum
CREATE TYPE "ServiceType" AS ENUM ('SUNDAY_MOUNT', 'SUNDAY_KIDS', 'SUNDAY_YOUTH_BOYS', 'SUNDAY_YOUTH_GIRLS', 'VILLAGE_SUNDAY_SCHOOL', 'VILLAGE_PRAYER_CELL', 'VILLAGE_SERVICE', 'PROMISE_SERVICE', 'BABY_DEDICATION', 'BAPTISM', 'MARRIAGE', 'SPECIAL_MEETING', 'VISION_FASTING', 'REVIVAL_PRAYER', 'FASTING_40DAYS', 'FUNERAL', 'EVENT_PREP');

-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('SUPER_ADMIN', 'ADMIN', 'USER', 'SYSTEM_ADMIN');

-- CreateEnum
CREATE TYPE "WorkStatus" AS ENUM ('FULL_TIME', 'PART_TIME', 'SELF_EMPLOYED', 'UNEMPLOYED', 'RETIRED');

-- CreateEnum
CREATE TYPE "VisitorFollowUpStatus" AS ENUM ('PENDING', 'CONTACTED', 'JOINED', 'NOT_INTERESTED');

-- CreateTable
CREATE TABLE "AttendanceRecord" (
    "id" VARCHAR(20) NOT NULL,
    "memberId" VARCHAR(36) NOT NULL,
    "present" BOOLEAN NOT NULL DEFAULT true,
    "absentReason" TEXT,
    "date" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "churchId" VARCHAR(20) NOT NULL,
    "updatedById" VARCHAR(36),

    CONSTRAINT "AttendanceRecord_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BabyDedication" (
    "id" VARCHAR(20) NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "babyName" JSONB NOT NULL,
    "fatherName" JSONB NOT NULL,
    "motherName" JSONB NOT NULL,
    "dob" TIMESTAMP(3) NOT NULL,
    "address" TEXT,
    "givenBy" JSONB,
    "churchPlace" VARCHAR(255),
    "photo" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "churchId" VARCHAR(20) NOT NULL,
    "phone" VARCHAR(20),
    "phoneNumber" VARCHAR(20),
    "updatedById" VARCHAR(36),

    CONSTRAINT "BabyDedication_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BaptismService" (
    "id" VARCHAR(20) NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "name" JSONB NOT NULL,
    "fatherName" JSONB,
    "dob" TIMESTAMP(3),
    "address" TEXT,
    "givenBy" JSONB,
    "churchPlace" VARCHAR(255),
    "photo" TEXT,
    "witness" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "churchId" VARCHAR(20) NOT NULL,
    "phone" VARCHAR(20),
    "updatedById" VARCHAR(36),

    CONSTRAINT "BaptismService_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BibleStudy" (
    "id" VARCHAR(20) NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "song" JSONB,
    "worship" JSONB,
    "prayer" JSONB,
    "message" JSONB,
    "totalMale" INTEGER DEFAULT 0,
    "totalFemale" INTEGER DEFAULT 0,
    "totalChildren" INTEGER DEFAULT 0,
    "total" INTEGER DEFAULT 0,
    "leadBy" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "churchId" VARCHAR(20) NOT NULL,
    "updatedById" VARCHAR(36),

    CONSTRAINT "BibleStudy_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BlessingPrayer" (
    "id" VARCHAR(20) NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "song" JSONB,
    "worship" JSONB,
    "prayer" JSONB,
    "message" JSONB,
    "leadBy" JSONB,
    "totalMale" INTEGER DEFAULT 0,
    "totalFemale" INTEGER DEFAULT 0,
    "totalChildren" INTEGER DEFAULT 0,
    "total" INTEGER DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "churchId" VARCHAR(20) NOT NULL,
    "isMember" BOOLEAN DEFAULT true,
    "updatedById" VARCHAR(36),

    CONSTRAINT "BlessingPrayer_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BreakingPrayer" (
    "id" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "song" JSONB,
    "worship" JSONB,
    "prayer" JSONB,
    "leadBy" JSONB,
    "totalMale" INTEGER DEFAULT 0,
    "totalFemale" INTEGER DEFAULT 0,
    "totalChildren" INTEGER DEFAULT 0,
    "total" INTEGER DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "churchId" VARCHAR(20) NOT NULL,
    "updatedById" VARCHAR(36),

    CONSTRAINT "BreakingPrayer_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CareCell" (
    "id" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "area" VARCHAR(50),
    "believerName" JSONB,
    "song" JSONB,
    "worship" JSONB,
    "prayer" JSONB,
    "messageHeading" VARCHAR(150),
    "message" JSONB,
    "totalMale" INTEGER DEFAULT 0,
    "totalFemale" INTEGER DEFAULT 0,
    "totalChildren" INTEGER DEFAULT 0,
    "total" INTEGER DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "churchId" VARCHAR(20) NOT NULL,
    "updatedById" VARCHAR(36),

    CONSTRAINT "CareCell_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ChurchConfig" (
    "id" VARCHAR(36) NOT NULL,
    "churchId" VARCHAR(20) NOT NULL,
    "services" JSONB NOT NULL DEFAULT '{}',
    "settings" JSONB NOT NULL DEFAULT '{}',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ChurchConfig_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CryForRevival" (
    "id" VARCHAR(20) NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "song" JSONB,
    "worship" JSONB,
    "prayer" JSONB,
    "leadBy" JSONB,
    "bibleMeditation" VARCHAR(100),
    "totalMale" INTEGER DEFAULT 0,
    "totalFemale" INTEGER DEFAULT 0,
    "totalChildren" INTEGER DEFAULT 0,
    "total" INTEGER DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "churchId" TEXT NOT NULL,
    "updatedById" VARCHAR(36),

    CONSTRAINT "CryForRevival_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DiscipleshipPrayer" (
    "id" VARCHAR(20) NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "song" JSONB,
    "worship" JSONB,
    "prayer" JSONB,
    "leadBy" JSONB,
    "bibleMeditation" VARCHAR(100),
    "totalMale" INTEGER DEFAULT 0,
    "totalFemale" INTEGER DEFAULT 0,
    "totalChildren" INTEGER DEFAULT 0,
    "total" INTEGER DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "churchId" VARCHAR(20) NOT NULL,
    "updatedById" VARCHAR(36),

    CONSTRAINT "DiscipleshipPrayer_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EventPreparation" (
    "id" VARCHAR(20) NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "event" VARCHAR(100) NOT NULL,
    "assignee" VARCHAR(100),
    "assigneePrefix" VARCHAR(10),
    "action" VARCHAR(100),
    "status" "EventStatus" NOT NULL DEFAULT 'PENDING',
    "totalMale" INTEGER DEFAULT 0,
    "totalFemale" INTEGER DEFAULT 0,
    "totalChildren" INTEGER DEFAULT 0,
    "total" INTEGER DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "churchId" VARCHAR(20) NOT NULL,
    "updatedById" VARCHAR(36),

    CONSTRAINT "EventPreparation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Family" (
    "id" VARCHAR(36) NOT NULL,
    "familyIdNo" VARCHAR(20) NOT NULL,
    "headName" JSONB NOT NULL,
    "gender" "Gender" NOT NULL DEFAULT 'MALE',
    "familyPhoto" TEXT,
    "offeringsTotal" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "churchId" VARCHAR(20) NOT NULL,
    "updatedById" VARCHAR(36),

    CONSTRAINT "Family_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FastingPrayer" (
    "id" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "song" JSONB,
    "worship" JSONB,
    "prayer" JSONB,
    "message" JSONB,
    "messageHeading" TEXT,
    "totalMale" INTEGER DEFAULT 0,
    "totalFemale" INTEGER DEFAULT 0,
    "totalChildren" INTEGER DEFAULT 0,
    "total" INTEGER DEFAULT 0,
    "nonMemberCount" INTEGER DEFAULT 0,
    "leadBy" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "churchId" TEXT NOT NULL,
    "updatedById" VARCHAR(36),

    CONSTRAINT "FastingPrayer_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FastingPrayer40Days" (
    "id" VARCHAR(20) NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "song" JSONB,
    "worship" JSONB,
    "prayer" JSONB,
    "message" JSONB,
    "messageHeading" VARCHAR(100),
    "leadBy" JSONB,
    "totalMale" INTEGER DEFAULT 0,
    "totalFemale" INTEGER DEFAULT 0,
    "totalChildren" INTEGER DEFAULT 0,
    "total" INTEGER DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "churchId" VARCHAR(20) NOT NULL,
    "updatedById" VARCHAR(36),

    CONSTRAINT "FastingPrayer40Days_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FuneralService" (
    "id" VARCHAR(20) NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "name" JSONB NOT NULL,
    "address" VARCHAR(200),
    "dateOfDeath" TIMESTAMP(3),
    "aadharNumber" VARCHAR(12),
    "photo" TEXT,
    "song" JSONB,
    "worship" JSONB,
    "message" JSONB,
    "churchPlace" VARCHAR(100),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "churchId" VARCHAR(20) NOT NULL,
    "updatedById" VARCHAR(36),

    CONSTRAINT "FuneralService_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GospelMinistry" (
    "id" VARCHAR(20) NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "whichArea" VARCHAR(100),
    "trackGiven" VARCHAR(100),
    "notes" VARCHAR(500),
    "leadBy" JSONB,
    "totalMale" INTEGER DEFAULT 0,
    "totalFemale" INTEGER DEFAULT 0,
    "totalChildren" INTEGER DEFAULT 0,
    "total" INTEGER DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "churchId" VARCHAR(20) NOT NULL,
    "updatedById" VARCHAR(36),

    CONSTRAINT "GospelMinistry_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "HealingPrayer" (
    "id" VARCHAR(20) NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "song" JSONB,
    "worship" JSONB,
    "prayer" JSONB,
    "message" JSONB,
    "leadBy" JSONB,
    "totalMale" INTEGER DEFAULT 0,
    "totalFemale" INTEGER DEFAULT 0,
    "totalChildren" INTEGER DEFAULT 0,
    "total" INTEGER DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "churchId" VARCHAR(20) NOT NULL,
    "updatedById" VARCHAR(36),

    CONSTRAINT "HealingPrayer_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "HospitalVisiting" (
    "id" VARCHAR(20) NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "time" TIME(6),
    "patientName" VARCHAR(100),
    "patientNamePrefix" VARCHAR(10),
    "hospitalName" VARCHAR(100),
    "whoWent" VARCHAR(100),
    "whoWentPrefix" VARCHAR(10),
    "problem" VARCHAR(150),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "churchId" VARCHAR(20) NOT NULL,
    "updatedById" VARCHAR(36),

    CONSTRAINT "HospitalVisiting_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "HouseVisiting" (
    "id" VARCHAR(20) NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "time" TIME(6),
    "name" VARCHAR(100),
    "namePrefix" VARCHAR(10),
    "area" VARCHAR(100),
    "whoWent" VARCHAR(100),
    "whoWentPrefix" VARCHAR(10),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "churchId" VARCHAR(20) NOT NULL,
    "updatedById" VARCHAR(36),

    CONSTRAINT "HouseVisiting_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "KidsService" (
    "id" VARCHAR(20) NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "prayer" JSONB,
    "song" JSONB,
    "memoryVerse" VARCHAR(100),
    "story" VARCHAR(100),
    "total" INTEGER DEFAULT 0,
    "snacks" VARCHAR(100),
    "sponsorBy" VARCHAR(100),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "churchId" VARCHAR(20) NOT NULL,
    "updatedById" VARCHAR(36),

    CONSTRAINT "KidsService_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Location" (
    "id" TEXT NOT NULL,
    "city" VARCHAR(100) NOT NULL,
    "district" VARCHAR(100),
    "state" VARCHAR(100),
    "pincode" VARCHAR(10) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Location_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MainMinister" (
    "id" VARCHAR(20) NOT NULL,
    "isMember" BOOLEAN NOT NULL DEFAULT true,
    "memberId" VARCHAR(20),
    "ministerName" VARCHAR(100) NOT NULL,
    "designation" VARCHAR(100),
    "phone" VARCHAR(20),
    "email" VARCHAR(50),
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "churchId" VARCHAR(20) NOT NULL,
    "updatedById" VARCHAR(36),
    "firstName" VARCHAR(100),
    "lastName" VARCHAR(100),
    "gender" VARCHAR(20),
    "birthdayDate" TIMESTAMP(3),
    "age" INTEGER,
    "weddingDate" TIMESTAMP(3),
    "marriedYears" INTEGER,
    "baptismDate" TIMESTAMP(3),
    "baptizedYears" INTEGER,
    "address" VARCHAR(255),
    "contactNo" VARCHAR(20),

    CONSTRAINT "MainMinister_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MainMinisterAttendance" (
    "id" VARCHAR(20) NOT NULL,
    "ministerId" VARCHAR(20) NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "present" BOOLEAN NOT NULL DEFAULT true,
    "absentReason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedById" VARCHAR(36),
    "churchId" VARCHAR(20) NOT NULL,

    CONSTRAINT "MainMinisterAttendance_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MarriageService" (
    "id" VARCHAR(20) NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "groomName" JSONB NOT NULL,
    "groomFatherName" VARCHAR(50),
    "groomFatherNamePrefix" VARCHAR(10),
    "groomWitnessName" VARCHAR(100),
    "groomWitnessNamePrefix" VARCHAR(10),
    "groomAddress" VARCHAR(200),
    "groomDob" TIMESTAMP(3),
    "groomEducation" VARCHAR(100),
    "groomPhone" VARCHAR(20),
    "groomWork" VARCHAR(100),
    "brideName" JSONB NOT NULL,
    "brideFatherName" VARCHAR(50),
    "brideFatherNamePrefix" VARCHAR(10),
    "brideAddress" VARCHAR(200),
    "brideDob" TIMESTAMP(3),
    "brideEducation" VARCHAR(100),
    "bridePhone" VARCHAR(20),
    "brideWork" VARCHAR(100),
    "brideWitnessName" VARCHAR(100),
    "brideWitnessNamePrefix" VARCHAR(10),
    "brideWitnessAddress" VARCHAR(200),
    "groomWitnessAddress" VARCHAR(200),
    "whoConducuted" JSONB,
    "marriagePlace" VARCHAR(200),
    "groomPhoto" TEXT,
    "bridePhoto" TEXT,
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
    "churchId" VARCHAR(20) NOT NULL,
    "updatedById" VARCHAR(36),

    CONSTRAINT "MarriageService_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Member" (
    "id" VARCHAR(36) NOT NULL,
    "familyId" VARCHAR(36) NOT NULL,
    "memberType" "MemberType" NOT NULL DEFAULT 'REGULAR',
    "firstName" VARCHAR(50) NOT NULL,
    "firstNamePrefix" VARCHAR(10),
    "lastName" VARCHAR(50) NOT NULL,
    "fatherName" VARCHAR(100),
    "lastNamePrefix" VARCHAR(10),
    "relationship" VARCHAR(30) NOT NULL,
    "gender" "Gender" NOT NULL,
    "status" "MemberStatus" NOT NULL,
    "dob" TIMESTAMP(3),
    "dateOfWedding" TIMESTAMP(3),
    "dateOfBaptism" TIMESTAMP(3),
    "contactNo" VARCHAR(15),
    "whatsappNo" VARCHAR(15),
    "street" VARCHAR(100),
    "area" VARCHAR(100),
    "areaCode" VARCHAR(10),
    "taluk" VARCHAR(50),
    "pincode" VARCHAR(10),
    "educationDetail" VARCHAR(100),
    "stdDegree" VARCHAR(50),
    "passYear" VARCHAR(10),
    "occupation" "OccupationType",
    "businessProfession" VARCHAR(100),
    "jobTitle" VARCHAR(100),
    "companyName" VARCHAR(100),
    "officeAddress" VARCHAR(200),
    "workStatus" "WorkStatus",
    "memberPhoto" TEXT,
    "aadharNo" VARCHAR(12),
    "panNo" VARCHAR(15),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "churchId" VARCHAR(20) NOT NULL,
    "age" INTEGER,
    "baptizedYears" INTEGER,
    "courseDuration" INTEGER,
    "currentLevel" VARCHAR(50),
    "educationYearLevel" INTEGER,
    "doorNoBuilding" VARCHAR(100),
    "educationData" JSONB DEFAULT '{}',
    "educationStatus" VARCHAR(20),
    "educationType" VARCHAR(20),
    "isDeceased" BOOLEAN NOT NULL DEFAULT false,
    "lastUpdated" TIMESTAMP(6),
    "marriedYears" INTEGER,
    "memberId" VARCHAR(20) NOT NULL,
    "offeringsTotal" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "milestones" JSONB DEFAULT '[]',
    "nextStep" VARCHAR(50),
    "notifications" JSONB DEFAULT '[]',
    "updatedById" VARCHAR(36),

    CONSTRAINT "Member_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MinistersPrayer" (
    "id" VARCHAR(20) NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "song" JSONB,
    "worship" JSONB,
    "prayer" JSONB,
    "leadBy" JSONB,
    "bibleMeditation" VARCHAR(100),
    "nonMemberCount" INTEGER DEFAULT 0,
    "totalMale" INTEGER DEFAULT 0,
    "totalFemale" INTEGER DEFAULT 0,
    "totalChildren" INTEGER DEFAULT 0,
    "total" INTEGER DEFAULT 0,
    "totalMinister" INTEGER DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "churchId" VARCHAR(20) NOT NULL,
    "updatedById" VARCHAR(36),

    CONSTRAINT "MinistersPrayer_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MinistersPrayerAttendance" (
    "id" VARCHAR(20) NOT NULL,
    "ministersPrayerId" VARCHAR(20) NOT NULL,
    "memberId" VARCHAR(20),
    "isMember" BOOLEAN NOT NULL DEFAULT true,
    "ministerName" VARCHAR(100),
    "absentReason" TEXT,
    "present" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedById" VARCHAR(36),

    CONSTRAINT "MinistersPrayerAttendance_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Missionary" (
    "id" VARCHAR(50) NOT NULL,
    "state" VARCHAR(50),
    "field" VARCHAR(50),
    "name" VARCHAR(100) NOT NULL,
    "namePrefix" VARCHAR(10),
    "fatherName" VARCHAR(100),
    "fatherNamePrefix" VARCHAR(10),
    "gender" "Gender",
    "dob" TIMESTAMP(3),
    "bloodGroup" VARCHAR(20),
    "maritalStatus" "MaritalStatus",
    "yearsOfMinistry" INTEGER,
    "address" VARCHAR(255),
    "city" VARCHAR(100),
    "pincode" VARCHAR(20),
    "phone" VARCHAR(20),
    "whatsapp" VARCHAR(20),
    "email" VARCHAR(100),
    "panNo" VARCHAR(50),
    "aadharNo" VARCHAR(20),
    "familyPhoto" TEXT,
    "children" JSONB,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "churchId" VARCHAR(50) NOT NULL,
    "AcName" VARCHAR(100),
    "Amount" INTEGER,
    "childDob" TIMESTAMP(3),
    "childName" VARCHAR(100),
    "childNamePrefix" VARCHAR(10),
    "ifscCode" VARCHAR(50),
    "member" BOOLEAN NOT NULL DEFAULT false,
    "missionaryAcNo" VARCHAR(50),
    "month" TIMESTAMP(3) NOT NULL,
    "reportMonth" TIMESTAMP(3),
    "reportFamilyPhoto" TEXT,
    "sponsorName" TEXT,
    "sponsorIsMember" BOOLEAN DEFAULT true,
    "sponsorMemberId" TEXT,
    "givenAmount" DECIMAL(12,2),
    "upload" TEXT,
    "reportFile" TEXT,
    "reportReceived" BOOLEAN DEFAULT false,
    "receivedDate" TIMESTAMP(3),
    "notes" TEXT,
    "reportCreatedAt" TIMESTAMP(3),
    "reportUpdatedAt" TIMESTAMP(3),
    "spouseDob" TIMESTAMP(3),
    "spouseName" VARCHAR(100),
    "spouseNamePrefix" VARCHAR(10),
    "updatedById" VARCHAR(36),

    CONSTRAINT "Missionary_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MorningDevotion" (
    "id" VARCHAR(20) NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "song" JSONB,
    "worship" JSONB,
    "prayer" JSONB,
    "bibleReading" JSONB,
    "leadBy" JSONB,
    "biblePortion" VARCHAR(100),
    "meditation" VARCHAR(100),
    "totalMale" INTEGER DEFAULT 0,
    "totalFemale" INTEGER DEFAULT 0,
    "totalChildren" INTEGER DEFAULT 0,
    "total" INTEGER DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "churchId" VARCHAR(20) NOT NULL,
    "updatedById" VARCHAR(36),

    CONSTRAINT "MorningDevotion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Offering" (
    "id" VARCHAR(20) NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "month" VARCHAR(7),
    "isMember" BOOLEAN NOT NULL,
    "memberId" VARCHAR(36),
    "memberName" VARCHAR(100),
    "memberNamePrefix" VARCHAR(10),
    "offeringService" VARCHAR(100),
    "offeringType" VARCHAR(100),
    "amount" DECIMAL(12,2),
    "totalAmount" DECIMAL(12,2),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "churchId" VARCHAR(20) NOT NULL,
    "updatedById" VARCHAR(36),

    CONSTRAINT "Offering_pkey" PRIMARY KEY ("id")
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
    "churchId" TEXT NOT NULL,
    "updatedById" VARCHAR(36),
    "firstName" VARCHAR(100),
    "lastName" VARCHAR(100),
    "gender" VARCHAR(20),
    "birthdayDate" TIMESTAMP(3),
    "age" INTEGER,
    "weddingDate" TIMESTAMP(3),
    "marriedYears" INTEGER,
    "baptismDate" TIMESTAMP(3),
    "baptizedYears" INTEGER,
    "address" VARCHAR(255),
    "contactNo" VARCHAR(20),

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
    "updatedById" VARCHAR(36),

    CONSTRAINT "PrayerRoomMinisterAttendance_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PreparationPrayer" (
    "id" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "isMember" BOOLEAN DEFAULT true,
    "leadBy" JSONB,
    "song" JSONB,
    "worship" JSONB,
    "prayer" JSONB,
    "totalMale" INTEGER DEFAULT 0,
    "totalFemale" INTEGER DEFAULT 0,
    "totalChildren" INTEGER DEFAULT 0,
    "total" INTEGER DEFAULT 0,
    "nonMemberCount" INTEGER DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "churchId" TEXT NOT NULL,
    "updatedById" VARCHAR(36),

    CONSTRAINT "PreparationPrayer_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PromiseService" (
    "id" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "song" JSONB,
    "worship" JSONB,
    "prayer" JSONB,
    "message" JSONB,
    "promiseWord" TEXT,
    "offering" TEXT,
    "offeringSongs" JSONB,
    "totalMale" INTEGER DEFAULT 0,
    "totalFemale" INTEGER DEFAULT 0,
    "totalChildren" INTEGER DEFAULT 0,
    "total" INTEGER DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "churchId" TEXT NOT NULL,
    "updatedById" VARCHAR(36),

    CONSTRAINT "PromiseService_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RevivalPrayerMeeting" (
    "id" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "isMember" BOOLEAN DEFAULT true,
    "leadBy" JSONB,
    "song" JSONB,
    "worship" JSONB,
    "prayer" JSONB,
    "message" JSONB,
    "messageHeading" VARCHAR(100),
    "totalMale" INTEGER DEFAULT 0,
    "totalFemale" INTEGER DEFAULT 0,
    "totalChildren" INTEGER DEFAULT 0,
    "total" INTEGER DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "churchId" VARCHAR(20) NOT NULL,
    "updatedById" VARCHAR(36),

    CONSTRAINT "RevivalPrayerMeeting_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RoundsPrayer" (
    "id" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "leadBy" JSONB,
    "whichArea" TEXT,
    "prayer" JSONB,
    "totalMale" INTEGER DEFAULT 0,
    "totalFemale" INTEGER DEFAULT 0,
    "totalChildren" INTEGER DEFAULT 0,
    "total" INTEGER DEFAULT 0,
    "nonMemberCount" INTEGER DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "churchId" TEXT NOT NULL,
    "updatedById" VARCHAR(36),

    CONSTRAINT "RoundsPrayer_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Service" (
    "id" VARCHAR(20) NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "village" VARCHAR(100),
    "songAndWorship" JSONB,
    "prayer" JSONB,
    "bibleReading" JSONB,
    "biblePortion" VARCHAR(255),
    "messageHeading" VARCHAR(255),
    "message" JSONB,
    "offering" VARCHAR(100),
    "totalMale" INTEGER DEFAULT 0,
    "totalFemale" INTEGER DEFAULT 0,
    "totalChildren" INTEGER DEFAULT 0,
    "total" INTEGER DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "churchId" VARCHAR(20) NOT NULL,
    "updatedById" VARCHAR(36),

    CONSTRAINT "Service_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SpecialMeeting" (
    "id" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "meetingName" VARCHAR(100),
    "song" JSONB,
    "worship" JSONB,
    "prayer" JSONB,
    "offeringSong" JSONB,
    "message" JSONB,
    "messageVerse" VARCHAR(100),
    "leadBy" JSONB,
    "totalMale" INTEGER DEFAULT 0,
    "totalFemale" INTEGER DEFAULT 0,
    "totalChildren" INTEGER DEFAULT 0,
    "total" INTEGER DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "churchId" VARCHAR(20) NOT NULL,
    "updatedById" VARCHAR(36),

    CONSTRAINT "SpecialMeeting_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SundayMountService" (
    "id" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "serviceNumber" VARCHAR(50) NOT NULL,
    "sponsorBy" VARCHAR(100),
    "song" JSONB,
    "worship" JSONB,
    "prayer" JSONB,
    "bibleReading" JSONB,
    "biblePortion" VARCHAR(100),
    "offeringSong" JSONB,
    "communionService" BOOLEAN NOT NULL DEFAULT false,
    "message" JSONB,
    "messageHeading" VARCHAR(100),
    "closingPrayer" VARCHAR(100),
    "leadBy" JSONB,
    "totalMale" INTEGER DEFAULT 0,
    "totalFemale" INTEGER DEFAULT 0,
    "totalChildren" INTEGER DEFAULT 0,
    "total" INTEGER DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "churchId" VARCHAR(20) NOT NULL,
    "updatedById" VARCHAR(36),

    CONSTRAINT "SundayMountService_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "password" TEXT NOT NULL,
    "role" "UserRole" NOT NULL DEFAULT 'USER',
    "responsibility" VARCHAR(255),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "churchId" TEXT,
    "isActive" BOOLEAN DEFAULT true,
    "photo" TEXT,
    "enabledServices" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "createdById" VARCHAR(36),

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VillagePrayerCell" (
    "id" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "village" TEXT NOT NULL,
    "songAndWorship" JSONB,
    "prayer" JSONB,
    "biblePortion" TEXT,
    "message" JSONB,
    "messageHeading" TEXT,
    "totalMale" INTEGER DEFAULT 0,
    "totalFemale" INTEGER DEFAULT 0,
    "totalChildren" INTEGER DEFAULT 0,
    "total" INTEGER DEFAULT 0,
    "ministerMale" INTEGER DEFAULT 0,
    "ministerFemale" INTEGER DEFAULT 0,
    "ministerChildren" INTEGER DEFAULT 0,
    "ministerTotal" INTEGER DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "churchId" TEXT NOT NULL,
    "updatedById" VARCHAR(36),

    CONSTRAINT "VillagePrayerCell_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VillageService" (
    "id" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "village" TEXT NOT NULL,
    "songAndWorship" JSONB,
    "prayer" JSONB,
    "bibleReading" JSONB,
    "biblePortion" TEXT,
    "offering" TEXT,
    "message" JSONB,
    "messageHeading" TEXT,
    "totalMale" INTEGER DEFAULT 0,
    "totalFemale" INTEGER DEFAULT 0,
    "totalChildren" INTEGER DEFAULT 0,
    "total" INTEGER DEFAULT 0,
    "ministerMale" INTEGER DEFAULT 0,
    "ministerFemale" INTEGER DEFAULT 0,
    "ministerChildren" INTEGER DEFAULT 0,
    "ministerTotal" INTEGER DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "churchId" TEXT NOT NULL,
    "updatedById" VARCHAR(36),

    CONSTRAINT "VillageService_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VillageSundaySchool" (
    "id" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "village" TEXT NOT NULL,
    "PrayerLeadby" JSONB,
    "totalMale" INTEGER DEFAULT 0,
    "totalFemale" INTEGER DEFAULT 0,
    "totalChildren" INTEGER DEFAULT 0,
    "total" INTEGER DEFAULT 0,
    "ministerMale" INTEGER DEFAULT 0,
    "ministerFemale" INTEGER DEFAULT 0,
    "ministerChildren" INTEGER DEFAULT 0,
    "ministerTotal" INTEGER DEFAULT 0,
    "snacks" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "churchId" TEXT NOT NULL,
    "updatedById" VARCHAR(36),

    CONSTRAINT "VillageSundaySchool_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VisionFastingPrayer" (
    "id" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "song" JSONB,
    "worship" JSONB,
    "prayer" JSONB,
    "message" JSONB,
    "messageHeading" VARCHAR(100),
    "leadBy" JSONB,
    "totalMale" INTEGER DEFAULT 0,
    "totalFemale" INTEGER DEFAULT 0,
    "totalChildren" INTEGER DEFAULT 0,
    "total" INTEGER DEFAULT 0,
    "nonMemberCount" INTEGER DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "churchId" VARCHAR(20) NOT NULL,
    "updatedById" VARCHAR(36),

    CONSTRAINT "VisionFastingPrayer_pkey" PRIMARY KEY ("id")
);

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
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "churchId" TEXT NOT NULL,
    "updatedById" VARCHAR(36),

    CONSTRAINT "Visitor_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "NewBeliever" (
    "id" VARCHAR(20) NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "namePrefix" VARCHAR(10),
    "dob" TIMESTAMP(3),
    "gender" VARCHAR(20),
    "age" INTEGER,
    "phone" VARCHAR(20),
    "address" VARCHAR(255),
    "maritalStatus" VARCHAR(50),
    "whoBroughtToChurch" VARCHAR(255),
    "canContactPhoneLetter" BOOLEAN NOT NULL DEFAULT false,
    "canVisitHome" BOOLEAN NOT NULL DEFAULT false,
    "memberOfOtherChurch" BOOLEAN NOT NULL DEFAULT false,
    "otherChurchName" VARCHAR(255),
    "prayerNeeds" VARCHAR(500),
    "date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "churchId" VARCHAR(20) NOT NULL,
    "updatedById" VARCHAR(36),

    CONSTRAINT "NewBeliever_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WatchmanPrayer" (
    "id" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "leadBy" JSONB,
    "song" JSONB,
    "worship" JSONB,
    "prayer" JSONB,
    "points" VARCHAR(200),
    "totalMale" INTEGER DEFAULT 0,
    "totalFemale" INTEGER DEFAULT 0,
    "totalChildren" INTEGER DEFAULT 0,
    "total" INTEGER DEFAULT 0,
    "nonMemberCount" INTEGER DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "churchId" TEXT NOT NULL,
    "updatedById" VARCHAR(36),

    CONSTRAINT "WatchmanPrayer_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WomensPrayer" (
    "id" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "leadBy" JSONB,
    "song" JSONB,
    "worship" JSONB,
    "bibleReading" JSONB,
    "prayer" JSONB,
    "message" JSONB,
    "messageHeading" TEXT,
    "totalMale" INTEGER DEFAULT 0,
    "totalFemale" INTEGER DEFAULT 0,
    "totalChildren" INTEGER DEFAULT 0,
    "total" INTEGER DEFAULT 0,
    "nonMemberCount" INTEGER DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "churchId" TEXT NOT NULL,
    "updatedById" VARCHAR(36),

    CONSTRAINT "WomensPrayer_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StockDetails" (
    "id" VARCHAR(20) NOT NULL,
    "stockName" VARCHAR(150) NOT NULL,
    "dayOfEntry" TIMESTAMP(3) NOT NULL,
    "noOfStock" INTEGER DEFAULT 0,
    "billDate" TIMESTAMP(3),
    "warranty" VARCHAR(200),
    "billAmount" DECIMAL(12,2),
    "sponsor" VARCHAR(100),
    "remarks" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "churchId" VARCHAR(20) NOT NULL,
    "updatedById" VARCHAR(36),

    CONSTRAINT "StockDetails_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VehicleMaintained" (
    "id" VARCHAR(20) NOT NULL,
    "vehicleName" VARCHAR(150) NOT NULL,
    "vehicleNo" VARCHAR(50) NOT NULL,
    "dateOfMaintained" TIMESTAMP(3) NOT NULL,
    "workDone" TEXT,
    "billAmount" DECIMAL(12,2),
    "remarks" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "churchId" VARCHAR(20) NOT NULL,
    "updatedById" VARCHAR(36),

    CONSTRAINT "VehicleMaintained_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GensetMaintained" (
    "id" VARCHAR(20) NOT NULL,
    "gensetName" VARCHAR(150) NOT NULL,
    "modelNo" VARCHAR(100),
    "dateOfMaintained" TIMESTAMP(3) NOT NULL,
    "workDone" TEXT,
    "billAmount" DECIMAL(12,2),
    "remarks" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "churchId" VARCHAR(20) NOT NULL,
    "updatedById" VARCHAR(36),

    CONSTRAINT "GensetMaintained_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ACMaintained" (
    "id" VARCHAR(20) NOT NULL,
    "acName" VARCHAR(150) NOT NULL,
    "modelNo" VARCHAR(100),
    "dateOfMaintained" TIMESTAMP(3) NOT NULL,
    "workDone" TEXT,
    "billAmount" DECIMAL(12,2),
    "remarks" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "churchId" VARCHAR(20) NOT NULL,
    "updatedById" VARCHAR(36),

    CONSTRAINT "ACMaintained_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "YouthBoysMeeting" (
    "id" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "prayer" JSONB,
    "song" JSONB,
    "sharing" TEXT,
    "total" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "churchId" TEXT NOT NULL,
    "updatedById" VARCHAR(36),

    CONSTRAINT "YouthBoysMeeting_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "YouthGirlsMeeting" (
    "id" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "prayer" JSONB,
    "song" JSONB,
    "sharing" TEXT,
    "total" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "churchId" TEXT NOT NULL,
    "updatedById" VARCHAR(36),

    CONSTRAINT "YouthGirlsMeeting_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "churches" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "address" TEXT,
    "city" VARCHAR(100),
    "pincode" VARCHAR(6),
    "phone" TEXT,
    "email" TEXT,
    "website" TEXT,
    "logo" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "churches_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ClassGrade" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "gradeOrder" INTEGER NOT NULL,
    "teacher" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "churchId" TEXT NOT NULL,
    "updatedById" VARCHAR(36),

    CONSTRAINT "ClassGrade_pkey" PRIMARY KEY ("id")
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
    "updatedById" VARCHAR(36),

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
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "updatedById" VARCHAR(36),

    CONSTRAINT "MissionaryMonthlyReport_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MissionarySpouse" (
    "id" TEXT NOT NULL,
    "missionaryId" TEXT NOT NULL,
    "spouseName" TEXT,
    "dob" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedById" VARCHAR(36),

    CONSTRAINT "MissionarySpouse_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PendingMember" (
    "id" VARCHAR(36) NOT NULL,
    "familyId" VARCHAR(36) NOT NULL,
    "churchId" VARCHAR(20) NOT NULL,
    "memberType" "MemberType" NOT NULL DEFAULT 'REGULAR',
    "firstName" VARCHAR(50) NOT NULL,
    "firstNamePrefix" VARCHAR(10),
    "lastName" VARCHAR(50) NOT NULL,
    "lastNamePrefix" VARCHAR(10),
    "relationship" VARCHAR(30) NOT NULL,
    "gender" "Gender" NOT NULL,
    "status" "MemberStatus" NOT NULL,
    "dob" TIMESTAMP(3),
    "dateOfWedding" TIMESTAMP(3),
    "dateOfBaptism" TIMESTAMP(3),
    "contactNo" VARCHAR(15),
    "whatsappNo" VARCHAR(15),
    "street" VARCHAR(100),
    "area" VARCHAR(100),
    "areaCode" VARCHAR(10),
    "taluk" VARCHAR(50),
    "pincode" VARCHAR(10),
    "educationDetail" VARCHAR(100),
    "stdDegree" VARCHAR(50),
    "passYear" VARCHAR(10),
    "occupation" "OccupationType",
    "businessProfession" VARCHAR(100),
    "jobTitle" VARCHAR(100),
    "companyName" VARCHAR(100),
    "officeAddress" VARCHAR(200),
    "workStatus" "WorkStatus",
    "memberPhoto" TEXT,
    "aadharNo" VARCHAR(12),
    "panNo" VARCHAR(15),
    "age" INTEGER,
    "baptizedYears" INTEGER,
    "courseDuration" INTEGER,
    "currentLevel" VARCHAR(50),
    "educationYearLevel" INTEGER,
    "doorNoBuilding" VARCHAR(100),
    "educationData" JSONB DEFAULT '{}',
    "educationStatus" VARCHAR(20),
    "educationType" VARCHAR(20),
    "marriedYears" INTEGER,
    "submittedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PendingMember_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ChurchConfig_churchId_key" ON "ChurchConfig"("churchId");

-- CreateIndex
CREATE UNIQUE INDEX "Family_familyIdNo_key" ON "Family"("familyIdNo");

-- CreateIndex
CREATE INDEX "Location_city_idx" ON "Location"("city");

-- CreateIndex
CREATE INDEX "Location_pincode_idx" ON "Location"("pincode");

-- CreateIndex
CREATE UNIQUE INDEX "Location_city_pincode_key" ON "Location"("city", "pincode");

-- CreateIndex
CREATE UNIQUE INDEX "PrayerRoomMinisterAttendance_ministerId_date_key" ON "PrayerRoomMinisterAttendance"("ministerId", "date");

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE UNIQUE INDEX "MissionaryMonthlyReport_missionaryId_reportMonth_key" ON "MissionaryMonthlyReport"("missionaryId", "reportMonth");

-- CreateIndex
CREATE UNIQUE INDEX "MissionarySpouse_missionaryId_key" ON "MissionarySpouse"("missionaryId");

-- AddForeignKey
ALTER TABLE "CryForRevival" ADD CONSTRAINT "CryForRevival_churchId_fkey" FOREIGN KEY ("churchId") REFERENCES "churches"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FastingPrayer" ADD CONSTRAINT "FastingPrayer_churchId_fkey" FOREIGN KEY ("churchId") REFERENCES "churches"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Member" ADD CONSTRAINT "Member_familyId_fkey" FOREIGN KEY ("familyId") REFERENCES "Family"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PrayerRoomMinisterAttendance" ADD CONSTRAINT "PrayerRoomMinisterAttendance_ministerId_fkey" FOREIGN KEY ("ministerId") REFERENCES "PrayerRoomMinister"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "User" ADD CONSTRAINT "User_churchId_fkey" FOREIGN KEY ("churchId") REFERENCES "churches"("id") ON DELETE CASCADE ON UPDATE CASCADE;
