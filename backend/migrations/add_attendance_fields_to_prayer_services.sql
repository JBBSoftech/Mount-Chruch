-- Add attendance fields to RoundsPrayer
ALTER TABLE "RoundsPrayer" 
ADD COLUMN IF NOT EXISTS "totalFemale" INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS "totalChildren" INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS "total" INTEGER DEFAULT 0;

-- Add attendance fields to MinistersPrayer
ALTER TABLE "MinistersPrayer" 
ADD COLUMN IF NOT EXISTS "totalMale" INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS "totalFemale" INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS "totalChildren" INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS "total" INTEGER DEFAULT 0;

-- Migrate existing totalMinister data to total (if any)
UPDATE "MinistersPrayer" 
SET "total" = "totalMinister" 
WHERE "total" = 0 AND "totalMinister" IS NOT NULL AND "totalMinister" > 0;

-- Optionally drop totalMinister column after migration (uncomment if needed)
-- ALTER TABLE "MinistersPrayer" DROP COLUMN IF EXISTS "totalMinister";
