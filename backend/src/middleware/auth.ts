import type { NextFunction, Request, Response } from "express";
import { prisma } from "../db/prisma.js";
import { sendError } from "../utils/api.js";
import { verifyAdminToken } from "../utils/jwt.js";
import { effectivePermissions, hasPermission, type Permission } from "../auth/permissions.js";

export const SESSION_COOKIE = "proxy_admin_session";
export const CSRF_COOKIE = "proxy_csrf";

export async function requireAdmin(req: Request, res: Response, next: NextFunction) {
  const token = req.cookies?.[SESSION_COOKIE] as string | undefined;
  if (!token) return sendError(res, 401, "AUTH_REQUIRED", "Inicia sesión para continuar.");

  try {
    const decoded = verifyAdminToken(token);
    const admin = await prisma.adminUser.findUnique({
      where: { id: decoded.sub },
      select: { id: true, username: true, email: true, fullName: true, phone: true, role: true, extraPermissions: true, isActive: true },
    });

    if (!admin?.isActive) {
      return sendError(res, 401, "AUTH_INVALID", "La sesión ya no es válida.");
    }

    req.admin = {
      id: admin.id,
      username: admin.username,
      email: admin.email,
      fullName: admin.fullName,
      phone: admin.phone,
      role: admin.role,
      extraPermissions: admin.extraPermissions,
      permissions: effectivePermissions(admin.role, admin.extraPermissions),
    };
    next();
  } catch {
    return sendError(res, 401, "AUTH_INVALID", "La sesión expiró o no es válida.");
  }
}

export function requirePermission(permission: Permission) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.admin || !hasPermission(req.admin.permissions, permission)) {
      return sendError(res, 403, "PERMISSION_DENIED", "Tu cuenta no tiene acceso a esta función.");
    }
    next();
  };
}
