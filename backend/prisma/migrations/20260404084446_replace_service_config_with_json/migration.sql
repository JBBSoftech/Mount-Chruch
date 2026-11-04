/*
  Warnings:

  - You are about to drop the `ServiceConfig` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "ServiceConfig" DROP CONSTRAINT "ServiceConfig_churchId_fkey";

-- DropTable
DROP TABLE "ServiceConfig";

-- CreateTable
CREATE TABLE "ChurchConfig" (
    "id" TEXT NOT NULL,
    "churchId" TEXT NOT NULL,
    "services" JSONB NOT NULL DEFAULT '{}',
    "settings" JSONB NOT NULL DEFAULT '{}',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ChurchConfig_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ChurchConfig_churchId_key" ON "ChurchConfig"("churchId");

-- AddForeignKey
ALTER TABLE "ChurchConfig" ADD CONSTRAINT "ChurchConfig_churchId_fkey" FOREIGN KEY ("churchId") REFERENCES "churches"("id") ON DELETE CASCADE ON UPDATE CASCADE;
