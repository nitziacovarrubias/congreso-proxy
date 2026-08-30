ALTER TABLE "Registration"
ADD COLUMN "browserTokenHash" TEXT;

CREATE UNIQUE INDEX "Registration_browserTokenHash_key"
ON "Registration"("browserTokenHash");