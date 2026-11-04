-- Add createdById column to User table
ALTER TABLE "User" 
ADD COLUMN "createdById" VARCHAR(36);
