-- CreateEnum
CREATE TYPE "AdminRole" AS ENUM ('ADMIN', 'SUPER_ADMIN');

-- CreateEnum
CREATE TYPE "AcademicLevel" AS ENUM ('HIGH_SCHOOL', 'UNIVERSITY', 'NOT_APPLICABLE');

-- CreateEnum
CREATE TYPE "RegistrationStatus" AS ENUM ('PENDING_CONTACT', 'PAYMENT_PENDING', 'PAYMENT_REVIEW', 'CONFIRMED', 'CANCELLED', 'REJECTED');

-- CreateEnum
CREATE TYPE "RegistrationSource" AS ENUM ('PUBLIC_FORM', 'ADMIN');

-- CreateEnum
CREATE TYPE "PaymentMethod" AS ENUM ('CASH', 'BANK_TRANSFER', 'OTHER');

-- CreateEnum
CREATE TYPE "PaymentStatus" AS ENUM ('PENDING', 'REPORTED', 'CONFIRMED', 'REJECTED', 'REFUNDED');

-- CreateEnum
CREATE TYPE "BadgeStatus" AS ENUM ('ACTIVE', 'REVOKED');

-- CreateEnum
CREATE TYPE "AttendanceSessionStatus" AS ENUM ('OPEN', 'CLOSED');

-- CreateEnum
CREATE TYPE "AttendanceSource" AS ENUM ('QR_CAMERA', 'MANUAL');

-- CreateEnum
CREATE TYPE "DeliveryStatus" AS ENUM ('LINK_READY', 'SENT', 'FAILED');

-- CreateEnum
CREATE TYPE "ProtectedAction" AS ENUM ('EDIT_REGISTRATION', 'CANCEL_REGISTRATION', 'DELETE_REGISTRATION', 'PAYMENT_OVERRIDE', 'REVOKE_BADGE', 'REGENERATE_BADGE');

-- CreateTable
CREATE TABLE "Event" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "edition" TEXT NOT NULL,
    "description" TEXT,
    "startDate" TIMESTAMP(3) NOT NULL,
    "endDate" TIMESTAMP(3) NOT NULL,
    "location" TEXT NOT NULL,
    "timezone" TEXT NOT NULL DEFAULT 'America/Hermosillo',
    "registrationOpen" BOOLEAN NOT NULL DEFAULT true,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Event_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Package" (
    "id" TEXT NOT NULL,
    "eventId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT,
    "price" DECIMAL(10,2) NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'MXN',
    "color" TEXT NOT NULL,
    "badgeBackgroundPath" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "displayOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Package_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Registration" (
    "id" TEXT NOT NULL,
    "folio" TEXT NOT NULL,
    "eventId" TEXT NOT NULL,
    "packageId" TEXT NOT NULL,
    "firstName" TEXT NOT NULL,
    "lastName" TEXT NOT NULL,
    "secondLastName" TEXT,
    "email" TEXT,
    "phone" TEXT NOT NULL,
    "isStudent" BOOLEAN NOT NULL DEFAULT false,
    "academicLevel" "AcademicLevel" NOT NULL DEFAULT 'NOT_APPLICABLE',
    "isITHStudent" BOOLEAN NOT NULL DEFAULT false,
    "controlNumber" TEXT,
    "institutionName" TEXT,
    "career" TEXT,
    "semester" INTEGER,
    "status" "RegistrationStatus" NOT NULL DEFAULT 'PENDING_CONTACT',
    "source" "RegistrationSource" NOT NULL DEFAULT 'PUBLIC_FORM',
    "packageNameSnapshot" TEXT NOT NULL,
    "packagePriceSnapshot" DECIMAL(10,2) NOT NULL,
    "whatsappConsent" BOOLEAN NOT NULL DEFAULT false,
    "privacyConsent" BOOLEAN NOT NULL DEFAULT false,
    "notes" TEXT,
    "submissionKey" TEXT,
    "confirmedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "Registration_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Payment" (
    "id" TEXT NOT NULL,
    "registrationId" TEXT NOT NULL,
    "amount" DECIMAL(10,2) NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'MXN',
    "method" "PaymentMethod" NOT NULL,
    "status" "PaymentStatus" NOT NULL DEFAULT 'PENDING',
    "reference" TEXT,
    "notes" TEXT,
    "confirmedByAdminId" TEXT,
    "confirmedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Payment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Badge" (
    "id" TEXT NOT NULL,
    "registrationId" TEXT NOT NULL,
    "qrToken" TEXT NOT NULL,
    "status" "BadgeStatus" NOT NULL DEFAULT 'ACTIVE',
    "generatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Badge_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AttendanceSession" (
    "id" TEXT NOT NULL,
    "eventId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "status" "AttendanceSessionStatus" NOT NULL DEFAULT 'OPEN',
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "endedAt" TIMESTAMP(3),
    "createdByAdminId" TEXT NOT NULL,
    "closedByAdminId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AttendanceSession_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AttendanceRecord" (
    "id" TEXT NOT NULL,
    "attendanceSessionId" TEXT NOT NULL,
    "registrationId" TEXT NOT NULL,
    "badgeId" TEXT NOT NULL,
    "scannedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "scannedByAdminId" TEXT,
    "source" "AttendanceSource" NOT NULL DEFAULT 'QR_CAMERA',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AttendanceRecord_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AdminUser" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "pinHash" TEXT NOT NULL,
    "role" "AdminRole" NOT NULL DEFAULT 'ADMIN',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "failedLoginAttempts" INTEGER NOT NULL DEFAULT 0,
    "lockedUntil" TIMESTAMP(3),
    "lastLoginAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AdminUser_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ActionAuthorization" (
    "id" TEXT NOT NULL,
    "adminId" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "action" "ProtectedAction" NOT NULL,
    "resourceId" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "usedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ActionAuthorization_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AuditLog" (
    "id" TEXT NOT NULL,
    "adminId" TEXT,
    "action" TEXT NOT NULL,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT,
    "metadata" JSONB,
    "ipAddress" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AuditLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WhatsAppDelivery" (
    "id" TEXT NOT NULL,
    "registrationId" TEXT NOT NULL,
    "status" "DeliveryStatus" NOT NULL,
    "providerMode" TEXT NOT NULL,
    "providerRef" TEXT,
    "errorCode" TEXT,
    "attemptedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "WhatsAppDelivery_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Event_isActive_startDate_idx" ON "Event"("isActive", "startDate");

-- CreateIndex
CREATE INDEX "Package_eventId_isActive_displayOrder_idx" ON "Package"("eventId", "isActive", "displayOrder");

-- CreateIndex
CREATE UNIQUE INDEX "Package_eventId_slug_key" ON "Package"("eventId", "slug");

-- CreateIndex
CREATE UNIQUE INDEX "Registration_folio_key" ON "Registration"("folio");

-- CreateIndex
CREATE UNIQUE INDEX "Registration_submissionKey_key" ON "Registration"("submissionKey");

-- CreateIndex
CREATE INDEX "Registration_eventId_status_createdAt_idx" ON "Registration"("eventId", "status", "createdAt");

-- CreateIndex
CREATE INDEX "Registration_packageId_status_idx" ON "Registration"("packageId", "status");

-- CreateIndex
CREATE INDEX "Registration_email_idx" ON "Registration"("email");

-- CreateIndex
CREATE INDEX "Registration_phone_idx" ON "Registration"("phone");

-- CreateIndex
CREATE INDEX "Registration_controlNumber_idx" ON "Registration"("controlNumber");

-- CreateIndex
CREATE INDEX "Registration_deletedAt_idx" ON "Registration"("deletedAt");

-- CreateIndex
CREATE INDEX "Payment_registrationId_status_createdAt_idx" ON "Payment"("registrationId", "status", "createdAt");

-- CreateIndex
CREATE INDEX "Payment_confirmedByAdminId_idx" ON "Payment"("confirmedByAdminId");

-- CreateIndex
CREATE UNIQUE INDEX "Badge_registrationId_key" ON "Badge"("registrationId");

-- CreateIndex
CREATE UNIQUE INDEX "Badge_qrToken_key" ON "Badge"("qrToken");

-- CreateIndex
CREATE INDEX "Badge_status_idx" ON "Badge"("status");

-- CreateIndex
CREATE INDEX "AttendanceSession_eventId_status_startedAt_idx" ON "AttendanceSession"("eventId", "status", "startedAt");

-- CreateIndex
CREATE INDEX "AttendanceSession_createdByAdminId_idx" ON "AttendanceSession"("createdByAdminId");

-- CreateIndex
CREATE INDEX "AttendanceSession_closedByAdminId_idx" ON "AttendanceSession"("closedByAdminId");

-- CreateIndex
CREATE INDEX "AttendanceRecord_registrationId_scannedAt_idx" ON "AttendanceRecord"("registrationId", "scannedAt");

-- CreateIndex
CREATE INDEX "AttendanceRecord_badgeId_idx" ON "AttendanceRecord"("badgeId");

-- CreateIndex
CREATE INDEX "AttendanceRecord_scannedByAdminId_idx" ON "AttendanceRecord"("scannedByAdminId");

-- CreateIndex
CREATE UNIQUE INDEX "AttendanceRecord_attendanceSessionId_registrationId_key" ON "AttendanceRecord"("attendanceSessionId", "registrationId");

-- Solo una toma de asistencia puede permanecer abierta por evento.
-- Este índice parcial protege la regla incluso ante solicitudes simultáneas.
CREATE UNIQUE INDEX "AttendanceSession_one_open_per_event_key"
ON "AttendanceSession"("eventId")
WHERE "status" = 'OPEN';

-- Reglas de integridad que complementan las validaciones de Zod.
ALTER TABLE "Event"
ADD CONSTRAINT "Event_valid_dates_check" CHECK ("endDate" >= "startDate");

ALTER TABLE "Package"
ADD CONSTRAINT "Package_nonnegative_price_check" CHECK ("price" >= 0);

ALTER TABLE "Payment"
ADD CONSTRAINT "Payment_nonnegative_amount_check" CHECK ("amount" >= 0);

ALTER TABLE "Registration"
ADD CONSTRAINT "Registration_semester_range_check" CHECK ("semester" IS NULL OR ("semester" BETWEEN 1 AND 20)),
ADD CONSTRAINT "Registration_phone_format_check" CHECK ("phone" ~ '^\+52[0-9]{10}$'),
ADD CONSTRAINT "Registration_academic_consistency_check" CHECK (
  (
    "isStudent" = false AND
    "academicLevel" = 'NOT_APPLICABLE' AND
    "isITHStudent" = false AND
    "controlNumber" IS NULL AND
    "semester" IS NULL
  ) OR (
    "isStudent" = true AND
    "academicLevel" IN ('HIGH_SCHOOL', 'UNIVERSITY') AND
    (
      ("isITHStudent" = true AND "academicLevel" = 'UNIVERSITY' AND "controlNumber" IS NOT NULL AND "semester" IS NOT NULL AND "career" IS NOT NULL)
      OR
      ("isITHStudent" = false AND "institutionName" IS NOT NULL)
    )
  )
);

ALTER TABLE "AttendanceSession"
ADD CONSTRAINT "AttendanceSession_status_dates_check" CHECK (
  ("status" = 'OPEN' AND "endedAt" IS NULL) OR
  ("status" = 'CLOSED' AND "endedAt" IS NOT NULL AND "endedAt" >= "startedAt")
);

-- CreateIndex
CREATE UNIQUE INDEX "AdminUser_email_key" ON "AdminUser"("email");

-- CreateIndex
CREATE INDEX "AdminUser_isActive_idx" ON "AdminUser"("isActive");

-- CreateIndex
CREATE UNIQUE INDEX "ActionAuthorization_tokenHash_key" ON "ActionAuthorization"("tokenHash");

-- CreateIndex
CREATE INDEX "ActionAuthorization_adminId_action_resourceId_expiresAt_idx" ON "ActionAuthorization"("adminId", "action", "resourceId", "expiresAt");

-- CreateIndex
CREATE INDEX "ActionAuthorization_expiresAt_usedAt_idx" ON "ActionAuthorization"("expiresAt", "usedAt");

-- CreateIndex
CREATE INDEX "AuditLog_adminId_createdAt_idx" ON "AuditLog"("adminId", "createdAt");

-- CreateIndex
CREATE INDEX "AuditLog_entityType_entityId_createdAt_idx" ON "AuditLog"("entityType", "entityId", "createdAt");

-- CreateIndex
CREATE INDEX "AuditLog_action_createdAt_idx" ON "AuditLog"("action", "createdAt");

-- CreateIndex
CREATE INDEX "WhatsAppDelivery_registrationId_attemptedAt_idx" ON "WhatsAppDelivery"("registrationId", "attemptedAt");

-- CreateIndex
CREATE INDEX "WhatsAppDelivery_status_attemptedAt_idx" ON "WhatsAppDelivery"("status", "attemptedAt");

-- AddForeignKey
ALTER TABLE "Package" ADD CONSTRAINT "Package_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Registration" ADD CONSTRAINT "Registration_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Registration" ADD CONSTRAINT "Registration_packageId_fkey" FOREIGN KEY ("packageId") REFERENCES "Package"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Payment" ADD CONSTRAINT "Payment_registrationId_fkey" FOREIGN KEY ("registrationId") REFERENCES "Registration"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Payment" ADD CONSTRAINT "Payment_confirmedByAdminId_fkey" FOREIGN KEY ("confirmedByAdminId") REFERENCES "AdminUser"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Badge" ADD CONSTRAINT "Badge_registrationId_fkey" FOREIGN KEY ("registrationId") REFERENCES "Registration"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AttendanceSession" ADD CONSTRAINT "AttendanceSession_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AttendanceSession" ADD CONSTRAINT "AttendanceSession_createdByAdminId_fkey" FOREIGN KEY ("createdByAdminId") REFERENCES "AdminUser"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AttendanceSession" ADD CONSTRAINT "AttendanceSession_closedByAdminId_fkey" FOREIGN KEY ("closedByAdminId") REFERENCES "AdminUser"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AttendanceRecord" ADD CONSTRAINT "AttendanceRecord_attendanceSessionId_fkey" FOREIGN KEY ("attendanceSessionId") REFERENCES "AttendanceSession"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AttendanceRecord" ADD CONSTRAINT "AttendanceRecord_registrationId_fkey" FOREIGN KEY ("registrationId") REFERENCES "Registration"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AttendanceRecord" ADD CONSTRAINT "AttendanceRecord_badgeId_fkey" FOREIGN KEY ("badgeId") REFERENCES "Badge"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AttendanceRecord" ADD CONSTRAINT "AttendanceRecord_scannedByAdminId_fkey" FOREIGN KEY ("scannedByAdminId") REFERENCES "AdminUser"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ActionAuthorization" ADD CONSTRAINT "ActionAuthorization_adminId_fkey" FOREIGN KEY ("adminId") REFERENCES "AdminUser"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AuditLog" ADD CONSTRAINT "AuditLog_adminId_fkey" FOREIGN KEY ("adminId") REFERENCES "AdminUser"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WhatsAppDelivery" ADD CONSTRAINT "WhatsAppDelivery_registrationId_fkey" FOREIGN KEY ("registrationId") REFERENCES "Registration"("id") ON DELETE RESTRICT ON UPDATE CASCADE;