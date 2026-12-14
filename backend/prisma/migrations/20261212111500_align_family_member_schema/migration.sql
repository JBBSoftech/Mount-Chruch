-- Align Family table with the current Prisma schema.

DO $$
DECLARE
    head_name_type TEXT;
    null_count BIGINT;
BEGIN
    SELECT udt_name
    INTO head_name_type
    FROM information_schema.columns
    WHERE table_schema = current_schema()
      AND table_name = 'Family'
      AND column_name = 'headName';

    IF head_name_type IS NULL THEN
        RAISE EXCEPTION 'Family.headName column does not exist';

    ELSIF head_name_type = 'jsonb' THEN
        ALTER TABLE "Family"
        ALTER COLUMN "headName" TYPE VARCHAR(50)
        USING (
            CASE
                WHEN jsonb_typeof("headName") = 'string'
                THEN "headName" #>> '{}'
                ELSE "headName"::text
            END
        )::VARCHAR(50);

    ELSIF head_name_type = 'varchar' THEN
        ALTER TABLE "Family"
        ALTER COLUMN "headName" TYPE VARCHAR(50)
        USING "headName"::VARCHAR(50);

    ELSE
        RAISE EXCEPTION 'Unexpected Family.headName type: %', head_name_type;
    END IF;

    -- Add headNamePrefix only if it does not already exist.
    IF NOT EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_schema = current_schema()
          AND table_name = 'Family'
          AND column_name = 'headNamePrefix'
    ) THEN
        ALTER TABLE "Family"
        ADD COLUMN "headNamePrefix" VARCHAR(10);
    END IF;

    -- Do not enforce NOT NULL if existing records contain NULL.
    SELECT COUNT(*)
    INTO null_count
    FROM "Family"
    WHERE "headName" IS NULL;

    IF null_count > 0 THEN
        RAISE EXCEPTION 'Family.headName contains % NULL records', null_count;
    END IF;

    ALTER TABLE "Family"
    ALTER COLUMN "headName" SET NOT NULL;
END $$;

-- Remove only Member.lastNamePrefix.
DO $$
DECLARE
    existing_values BIGINT;
BEGIN
    IF EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_schema = current_schema()
          AND table_name = 'Member'
          AND column_name = 'lastNamePrefix'
    ) THEN
        SELECT COUNT(*)
        INTO existing_values
        FROM "Member"
        WHERE "lastNamePrefix" IS NOT NULL;

        IF existing_values > 0 THEN
            RAISE EXCEPTION
                'Member.lastNamePrefix contains % non-NULL values. Export or review them before dropping the column.',
                existing_values;
        END IF;

        ALTER TABLE "Member"
        DROP COLUMN "lastNamePrefix";
    END IF;
END $$;
