-- Permisos adicionales por cuenta para conservar el rol base y permitir
-- combinaciones operativas sin crear un rol distinto por cada usuario.
CREATE TYPE "AdminPermission" AS ENUM (
    'PROFILE_READ',
    'REGISTRATIONS_READ',
    'REGISTRATIONS_WRITE',
    'PAYMENTS_WRITE',
    'ATTENDANCE_MANAGE',
    'SCANNER_USE',
    'ACTIVITIES_MANAGE',
    'FINANCIALS_VIEW',
    'SETTINGS_MANAGE',
    'BADGES_MANAGE',
    'USERS_MANAGE'
);

ALTER TABLE "AdminUser"
ADD COLUMN "extraPermissions" "AdminPermission"[] NOT NULL DEFAULT ARRAY[]::"AdminPermission"[];

ALTER TYPE "ProtectedAction" ADD VALUE 'MANAGE_USER_PERMISSIONS';

-- Accesos iniciales solicitados. Los permisos se suman a PAYMENT_OPERATOR.
UPDATE "AdminUser"
SET "extraPermissions" = ARRAY[
    'ATTENDANCE_MANAGE'::"AdminPermission",
    'SCANNER_USE'::"AdminPermission",
    'BADGES_MANAGE'::"AdminPermission"
]
WHERE "username" IN ('23330543', 'C23331086', '24330515');
