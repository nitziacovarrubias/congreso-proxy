import type { AdminRole } from "@prisma/client";

export const permissions = [
  "PROFILE_READ",
  "REGISTRATIONS_READ",
  "REGISTRATIONS_WRITE",
  "PAYMENTS_WRITE",
  "ATTENDANCE_MANAGE",
  "SCANNER_USE",
  "ACTIVITIES_MANAGE",
  "FINANCIALS_VIEW",
  "SETTINGS_MANAGE",
  "BADGES_MANAGE",
] as const;

export type Permission = (typeof permissions)[number];

const rolePermissions: Record<AdminRole, readonly Permission[]> = {
  SUPER_ADMIN: permissions,
  PAYMENT_OPERATOR: ["PROFILE_READ", "REGISTRATIONS_READ", "REGISTRATIONS_WRITE", "PAYMENTS_WRITE"],
  ATTENDANCE_OPERATOR: ["PROFILE_READ", "REGISTRATIONS_READ", "ATTENDANCE_MANAGE", "SCANNER_USE"],
};

export function permissionsForRole(role: AdminRole) {
  return [...rolePermissions[role]];
}

export function roleHasPermission(role: AdminRole, permission: Permission) {
  return rolePermissions[role].includes(permission);
}
