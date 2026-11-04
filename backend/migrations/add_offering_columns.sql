-- Add offeringService and offeringType columns to Offering table
ALTER TABLE "Offering" ADD COLUMN "offeringService" VARCHAR(100);
ALTER TABLE "Offering" ADD COLUMN "offeringType" VARCHAR(100);
