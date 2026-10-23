import type { AdminPermission, AdminRole } from "@prisma/client";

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
  "USERS_MANAGE",
] as const;

export type Permission = (typeof permissions)[number];

const rolePermissions: Record<AdminRole, readonly Permission[]> = {
  SUPER_ADMIN: permissions,
  PAYMENT_OPERATOR: ["PROFILE_READ", "REGISTRATIONS_READ", "REGISTRATIONS_WRITE", "PAYMENTS_WRITE"],
  ATTENDANCE_OPERATOR: ["PROFILE_READ", "REGISTRATIONS_READ", "ATTENDANCE_MANAGE", "SCANNER_USE"],
};

export const assignablePermissions = permissions.filter(
  (permission) => permission !== "PROFILE_READ" && permission !== "USERS_MANAGE",
);

export function permissionsForRole(role: AdminRole) {
  return [...rolePermissions[role]];
}

export function effectivePermissions(role: AdminRole, extraPermissions: readonly AdminPermission[] = []) {
  return [...new Set<Permission>([
    ...rolePermissions[role],
    ...extraPermissions.filter((permission): permission is Permission => permissions.includes(permission)),
  ])];
}

export function hasPermission(granted: readonly Permission[], permission: Permission) {
  return granted.includes(permission);
}
