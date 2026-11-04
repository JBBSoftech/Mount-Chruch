-- Fix marriage service ration card fields to support longer file URLs
-- Change from VarChar(20) to Text to accommodate S3 URLs

ALTER TABLE "MarriageService" 
ALTER COLUMN "groomRationCard" TYPE TEXT,
ALTER COLUMN "brideRationCard" TYPE TEXT;
