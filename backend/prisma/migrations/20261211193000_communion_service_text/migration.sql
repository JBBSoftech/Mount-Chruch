ALTER TABLE "SundayMountService"
ALTER COLUMN "communionService" DROP DEFAULT;

ALTER TABLE "SundayMountService"
ALTER COLUMN "communionService" TYPE VARCHAR(100)
USING (
  CASE
    WHEN "communionService" = TRUE THEN 'Yes'
    WHEN "communionService" = FALSE THEN 'No'
    ELSE NULL
  END
);