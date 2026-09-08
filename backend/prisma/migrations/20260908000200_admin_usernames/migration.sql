ALTER TABLE "AdminUser" ADD COLUMN "username" TEXT;

UPDATE "AdminUser"
SET "username" = "email"
WHERE "username" IS NULL;

ALTER TABLE "AdminUser"
  ALTER COLUMN "username" SET NOT NULL,
  ALTER COLUMN "email" DROP NOT NULL;

CREATE UNIQUE INDEX "AdminUser_username_key" ON "AdminUser"("username");
