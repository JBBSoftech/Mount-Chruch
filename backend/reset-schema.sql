-- Drop all foreign key constraints that depend on churches table
ALTER TABLE "User" DROP CONSTRAINT IF EXISTS "User_churchId_fkey";
ALTER TABLE "CryForRevival" DROP CONSTRAINT IF EXISTS "CryForRevival_churchId_fkey";
ALTER TABLE "FastingPrayer" DROP CONSTRAINT IF EXISTS "FastingPrayer_churchId_fkey";
ALTER TABLE "Family" DROP CONSTRAINT IF EXISTS "Family_churchId_fkey";
ALTER TABLE "Member" DROP CONSTRAINT IF EXISTS "Member_churchId_fkey";
ALTER TABLE "SundayMountService" DROP CONSTRAINT IF EXISTS "SundayMountService_churchId_fkey";
ALTER TABLE "VillageSundaySchool" DROP CONSTRAINT IF EXISTS "VillageSundaySchool_churchId_fkey";

-- Add more constraint drops as needed for all tables that reference churches
DO $$
DECLARE
    r RECORD;
BEGIN
    FOR r IN 
        SELECT conname, conrelid::regclass as table_name
        FROM pg_constraint 
        WHERE confrelid = 'churches'::regclass
    LOOP
        EXECUTE format('ALTER TABLE %I DROP CONSTRAINT IF EXISTS %I', r.table_name, r.conname);
    END LOOP;
END $$;
