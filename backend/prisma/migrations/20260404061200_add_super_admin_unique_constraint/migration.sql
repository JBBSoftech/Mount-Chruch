-- Add unique constraint to ensure only one super admin per church
-- This creates a partial unique index that only applies to SUPER_ADMIN role

CREATE UNIQUE INDEX "one_super_admin_per_church" 
ON "User" ("churchId") 
WHERE "role" = 'SUPER_ADMIN';
