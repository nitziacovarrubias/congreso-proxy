-- Roles operativos. Toda cuenta administrativa existente conserva acceso total.
ALTER TYPE "AdminRole" RENAME TO "AdminRole_old";
CREATE TYPE "AdminRole" AS ENUM ('SUPER_ADMIN', 'PAYMENT_OPERATOR', 'ATTENDANCE_OPERATOR');
ALTER TABLE "AdminUser" ALTER COLUMN "role" DROP DEFAULT;
ALTER TABLE "AdminUser"
  ALTER COLUMN "role" TYPE "AdminRole"
  USING (CASE WHEN "role"::text IN ('ADMIN', 'SUPER_ADMIN') THEN 'SUPER_ADMIN' ELSE 'ATTENDANCE_OPERATOR' END)::"AdminRole";
ALTER TABLE "AdminUser" ALTER COLUMN "role" SET DEFAULT 'ATTENDANCE_OPERATOR';
DROP TYPE "AdminRole_old";

ALTER TYPE "ProtectedAction" ADD VALUE IF NOT EXISTS 'RECORD_PAYMENT';
ALTER TYPE "ProtectedAction" ADD VALUE IF NOT EXISTS 'VOID_PAYMENT';
ALTER TYPE "ProtectedAction" ADD VALUE IF NOT EXISTS 'CANCEL_RESERVATION';

CREATE TYPE "FinancialStatus" AS ENUM ('UNPAID', 'PARTIAL', 'PAID');
CREATE TYPE "PaymentKind" AS ENUM ('PAYMENT', 'VOID', 'REFUND');
CREATE TYPE "ActivityType" AS ENUM ('WORKSHOP', 'VISIT');
CREATE TYPE "AttendanceType" AS ENUM ('EVENT', 'WORKSHOP', 'VISIT');

ALTER TABLE "AdminUser"
  ADD COLUMN "fullName" TEXT,
  ADD COLUMN "phone" TEXT,
  ALTER COLUMN "pinHash" DROP NOT NULL;

UPDATE "AdminUser"
SET "fullName" = COALESCE(NULLIF(split_part("email", '@', 1), ''), 'Administrador')
WHERE "fullName" IS NULL;

ALTER TABLE "AdminUser" ALTER COLUMN "fullName" SET NOT NULL;

CREATE TABLE "Activity" (
  "id" TEXT NOT NULL,
  "eventId" TEXT NOT NULL,
  "type" "ActivityType" NOT NULL,
  "name" TEXT NOT NULL,
  "location" TEXT,
  "capacity" INTEGER NOT NULL,
  "startsAt" TIMESTAMP(3),
  "endsAt" TIMESTAMP(3),
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "displayOrder" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Activity_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "Activity_capacity_check" CHECK ("capacity" > 0),
  CONSTRAINT "Activity_dates_check" CHECK ("endsAt" IS NULL OR "startsAt" IS NULL OR "endsAt" >= "startsAt")
);

ALTER TABLE "Registration"
  ADD COLUMN "financialStatus" "FinancialStatus" NOT NULL DEFAULT 'UNPAID',
  ADD COLUMN "amountPaid" DECIMAL(10,2) NOT NULL DEFAULT 0,
  ADD COLUMN "paymentOwnerAdminId" TEXT,
  ADD COLUMN "workshopId" TEXT,
  ADD COLUMN "visitId" TEXT,
  ADD COLUMN "badgeStyle" "BadgeStyle" NOT NULL DEFAULT 'BLUE';

ALTER TABLE "Payment"
  ADD COLUMN "kind" "PaymentKind" NOT NULL DEFAULT 'PAYMENT',
  ADD COLUMN "reversesPaymentId" TEXT,
  ADD COLUMN "reversalReason" TEXT,
  ADD COLUMN "voidedAt" TIMESTAMP(3),
  ADD COLUMN "voidedByAdminId" TEXT;

ALTER TABLE "AttendanceSession"
  ADD COLUMN "type" "AttendanceType" NOT NULL DEFAULT 'EVENT',
  ADD COLUMN "activityId" TEXT,
  ADD COLUMN "responsibleName" TEXT;

UPDATE "AttendanceSession" AS session
SET "responsibleName" = COALESCE(admin."fullName", admin."email", 'Staff PROXY')
FROM "AdminUser" AS admin
WHERE admin."id" = session."createdByAdminId" AND session."responsibleName" IS NULL;

UPDATE "AttendanceSession" SET "responsibleName" = 'Staff PROXY' WHERE "responsibleName" IS NULL;
ALTER TABLE "AttendanceSession" ALTER COLUMN "responsibleName" SET NOT NULL;

UPDATE "Registration" AS registration
SET
  "amountPaid" = totals.total,
  "financialStatus" = CASE
    WHEN registration."status" = 'CONFIRMED' OR totals.total >= registration."packagePriceSnapshot" THEN 'PAID'::"FinancialStatus"
    WHEN totals.total > 0 THEN 'PARTIAL'::"FinancialStatus"
    ELSE 'UNPAID'::"FinancialStatus"
  END,
  "paymentOwnerAdminId" = totals.owner_id,
  "badgeStyle" = COALESCE(badge."style", 'BLUE'::"BadgeStyle")
FROM (
  SELECT
    payment."registrationId",
    COALESCE(SUM(payment."amount") FILTER (WHERE payment."status" = 'CONFIRMED'), 0) AS total,
    (ARRAY_AGG(payment."confirmedByAdminId" ORDER BY COALESCE(payment."confirmedAt", payment."createdAt"), payment."createdAt")
      FILTER (WHERE payment."status" = 'CONFIRMED' AND payment."confirmedByAdminId" IS NOT NULL))[1] AS owner_id
  FROM "Payment" AS payment
  GROUP BY payment."registrationId"
) AS totals
LEFT JOIN "Badge" AS badge ON badge."registrationId" = totals."registrationId"
WHERE registration."id" = totals."registrationId";

UPDATE "Registration" AS registration
SET "badgeStyle" = badge."style"
FROM "Badge" AS badge
WHERE badge."registrationId" = registration."id";

DROP INDEX IF EXISTS "AttendanceSession_one_open_per_event_key";
ALTER TABLE "Payment" DROP CONSTRAINT IF EXISTS "Payment_nonnegative_amount_check";
ALTER TABLE "Payment" ADD CONSTRAINT "Payment_nonzero_amount_check" CHECK ("amount" <> 0);
ALTER TABLE "Registration" ADD CONSTRAINT "Registration_amount_paid_check" CHECK ("amountPaid" >= 0);

CREATE UNIQUE INDEX "Activity_eventId_type_name_key" ON "Activity"("eventId", "type", "name");
CREATE INDEX "Activity_eventId_type_isActive_displayOrder_idx" ON "Activity"("eventId", "type", "isActive", "displayOrder");
CREATE INDEX "Registration_financialStatus_createdAt_idx" ON "Registration"("financialStatus", "createdAt");
CREATE INDEX "Registration_paymentOwnerAdminId_idx" ON "Registration"("paymentOwnerAdminId");
CREATE INDEX "Registration_workshopId_idx" ON "Registration"("workshopId");
CREATE INDEX "Registration_visitId_idx" ON "Registration"("visitId");
CREATE INDEX "Payment_voidedByAdminId_idx" ON "Payment"("voidedByAdminId");
CREATE INDEX "Payment_reversesPaymentId_idx" ON "Payment"("reversesPaymentId");
CREATE INDEX "AttendanceSession_activityId_status_idx" ON "AttendanceSession"("activityId", "status");

ALTER TABLE "Activity" ADD CONSTRAINT "Activity_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Registration" ADD CONSTRAINT "Registration_paymentOwnerAdminId_fkey" FOREIGN KEY ("paymentOwnerAdminId") REFERENCES "AdminUser"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Registration" ADD CONSTRAINT "Registration_workshopId_fkey" FOREIGN KEY ("workshopId") REFERENCES "Activity"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Registration" ADD CONSTRAINT "Registration_visitId_fkey" FOREIGN KEY ("visitId") REFERENCES "Activity"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Payment" ADD CONSTRAINT "Payment_voidedByAdminId_fkey" FOREIGN KEY ("voidedByAdminId") REFERENCES "AdminUser"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Payment" ADD CONSTRAINT "Payment_reversesPaymentId_fkey" FOREIGN KEY ("reversesPaymentId") REFERENCES "Payment"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "AttendanceSession" ADD CONSTRAINT "AttendanceSession_activityId_fkey" FOREIGN KEY ("activityId") REFERENCES "Activity"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
