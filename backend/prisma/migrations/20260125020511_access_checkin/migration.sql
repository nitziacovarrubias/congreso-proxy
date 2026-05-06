-- CreateEnum
CREATE TYPE "PackageTier" AS ENUM ('MEGABYTE', 'GIGABYTE', 'TERABYTE', 'PETABYTE');

-- CreateEnum
CREATE TYPE "SessionType" AS ENUM ('CONFERENCE', 'WORKSHOP');

-- AlterTable
ALTER TABLE "Session" ADD COLUMN     "requiresAttendance" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "type" "SessionType" NOT NULL DEFAULT 'CONFERENCE';

-- AlterTable
ALTER TABLE "Ticket" ADD COLUMN     "package" "PackageTier" NOT NULL DEFAULT 'MEGABYTE';

-- CreateTable
CREATE TABLE "SessionAccess" (
    "id" SERIAL NOT NULL,
    "sessionId" INTEGER NOT NULL,
    "package" "PackageTier" NOT NULL,

    CONSTRAINT "SessionAccess_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CheckIn" (
    "id" SERIAL NOT NULL,
    "ticketId" INTEGER NOT NULL,
    "staffId" INTEGER,
    "scannedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CheckIn_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "SessionAccess_sessionId_package_key" ON "SessionAccess"("sessionId", "package");

-- CreateIndex
CREATE UNIQUE INDEX "CheckIn_ticketId_key" ON "CheckIn"("ticketId");

-- AddForeignKey
ALTER TABLE "SessionAccess" ADD CONSTRAINT "SessionAccess_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "Session"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CheckIn" ADD CONSTRAINT "CheckIn_ticketId_fkey" FOREIGN KEY ("ticketId") REFERENCES "Ticket"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CheckIn" ADD CONSTRAINT "CheckIn_staffId_fkey" FOREIGN KEY ("staffId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
