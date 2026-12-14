-- AlterTable
ALTER TABLE "BabyDedication" ALTER COLUMN "babyName" DROP NOT NULL,
ALTER COLUMN "fatherName" DROP NOT NULL,
ALTER COLUMN "motherName" DROP NOT NULL;

-- AlterTable
ALTER TABLE "BaptismService" ALTER COLUMN "name" DROP NOT NULL;

-- AlterTable
ALTER TABLE "Family" ALTER COLUMN "headName" DROP NOT NULL;

-- AlterTable
ALTER TABLE "FuneralService" ALTER COLUMN "name" DROP NOT NULL;

-- AlterTable
ALTER TABLE "MarriageService" ALTER COLUMN "groomName" DROP NOT NULL,
ALTER COLUMN "brideName" DROP NOT NULL;
