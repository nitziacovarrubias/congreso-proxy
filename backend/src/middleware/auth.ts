import type { NextFunction, Request, Response } from "express";
import { prisma } from "../db/prisma.js";
import { sendError } from "../utils/api.js";
import { verifyAdminToken } from "../utils/jwt.js";

export const SESSION_COOKIE = "proxy_admin_session";
export const CSRF_COOKIE = "proxy_csrf";

export async function requireAdmin(req: Request, res: Response, next: NextFunction) {
    const token = req.cookies?.[SESSION_COOKIE] as string | undefined;
    if (!token) return sendError(res, 401, "AUTH_REQUIRED", "Inicia sesión para continuar.");

    try {
        const decoded = verifyAdminToken(token);
        const admin = await prisma.adminUser.findUnique({
            where: { id: decoded.sub },
            select: { id: true, email: true, role: true, isActive: true },
        });

        if (!admin?.isActive) {
            return sendError(res, 401, "AUTH_INVALID", "La sesión ya no es válida.");
        }

        req.admin = { id: admin.id, email: admin.email, role: admin.role };
        next();
    } catch {
        return sendError(res, 401, "AUTH_INVALID", "La sesión expiró o no es válida.");
    }
}