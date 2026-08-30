import { Router } from "express";
import bcrypt from "bcrypt";
import {
    env,
    isProduction,
} from "../config/env.js";
import { prisma } from "../db/prisma.js";
import { CSRF_COOKIE, requireAdmin, SESSION_COOKIE } from "../middleware/auth.js";
import { requireCsrf } from "../middleware/csrf.js";
import { loginRateLimit, pinRateLimit } from "../middleware/rateLimits.js";
import { authorizeProtectedAction } from "../services/actionAuthorization.service.js";
import { writeAudit } from "../services/audit.service.js";
import { sendError, sendSuccess } from "../utils/api.js";
import { randomToken } from "../utils/crypto.js";
import { signAdminToken } from "../utils/jwt.js";
import { loginSchema, protectedActionSchema } from "../validators/schemas.js";

export const adminAuthRouter = Router();

const cookieBase = {
    secure: isProduction,
    sameSite: "lax" as const,
    path: "/",
};

const csrfCookieBase = {
    ...cookieBase,

    ...(env.COOKIE_DOMAIN
        ? {
            domain:
                env.COOKIE_DOMAIN,
          }
        : {}),
};

adminAuthRouter.post("/login", loginRateLimit, async (req, res) => {
    const input = loginSchema.parse(req.body);
    const admin = await prisma.adminUser.findUnique({ where: { email: input.email } });
    const now = new Date();

    if (!admin || !admin.isActive) {
        return sendError(res, 401, "INVALID_CREDENTIALS", "Correo o contraseña incorrectos.");
    }
    if (admin.lockedUntil && admin.lockedUntil > now) {
        return sendError(res, 423, "ACCOUNT_TEMPORARILY_LOCKED", "La cuenta está bloqueada temporalmente por seguridad.", {
            lockedUntil: admin.lockedUntil,
        });
    }

    const valid = await bcrypt.compare(input.password, admin.passwordHash);
    if (!valid) {
        const failedLoginAttempts = admin.failedLoginAttempts + 1;
        const lockedUntil = failedLoginAttempts >= 5 ? new Date(Date.now() + 15 * 60 * 1000) : null;
        await prisma.adminUser.update({
            where: { id: admin.id },
            data: { failedLoginAttempts, lockedUntil },
        });
        await writeAudit(prisma, {
            adminId: admin.id,
            action: "ADMIN_LOGIN_FAILED",
            entityType: "AdminUser",
            entityId: admin.id,
            metadata: { locked: Boolean(lockedUntil) },
            ipAddress: req.ip,
        });
        return sendError(res, 401, "INVALID_CREDENTIALS", "Correo o contraseña incorrectos.");
    }

    const token = signAdminToken({ sub: admin.id, role: admin.role, type: "admin" });
    const csrfToken = randomToken(24);
    res.cookie(
        SESSION_COOKIE,
        token,
        {
            ...cookieBase,
            httpOnly: true,
            maxAge:
                8 * 60 * 60 * 1000,
        }
    );

    res.cookie(
        CSRF_COOKIE,
        csrfToken,
        {
            ...csrfCookieBase,
            httpOnly: false,
            maxAge:
                8 * 60 * 60 * 1000,
        }
    );

    await prisma.$transaction([
        prisma.adminUser.update({
            where: { id: admin.id },
            data: { failedLoginAttempts: 0, lockedUntil: null, lastLoginAt: now },
        }),
        prisma.auditLog.create({
            data: {
                adminId: admin.id,
                action: "ADMIN_LOGIN_SUCCEEDED",
                entityType: "AdminUser",
                entityId: admin.id,
                ipAddress: req.ip,
            },
        }),
    ]);

    return sendSuccess(res, { user: { id: admin.id, email: admin.email, role: admin.role }, csrfToken }, "Sesión iniciada.");
});

adminAuthRouter.get("/me", requireAdmin, async (req, res) => {
    return sendSuccess(res, { user: req.admin });
});

adminAuthRouter.post("/logout", requireAdmin, requireCsrf, async (req, res) => {
    await writeAudit(prisma, {
        adminId: req.admin!.id,
        action: "ADMIN_LOGOUT",
        entityType: "AdminUser",
        entityId: req.admin!.id,
        ipAddress: req.ip,
    });
    res.clearCookie(
        SESSION_COOKIE,
        {
            ...cookieBase,
            httpOnly: true,
        }
    );

    res.clearCookie(
        CSRF_COOKIE,
        {
            ...csrfCookieBase,
            httpOnly: false,
        }
    );
    return sendSuccess(res, null, "Sesión cerrada.");
});

adminAuthRouter.post("/confirm-action", requireAdmin, requireCsrf, pinRateLimit, async (req, res) => {
    const input = protectedActionSchema.parse(req.body);
    const authorization = await authorizeProtectedAction({
        adminId: req.admin!.id,
        pin: input.pin,
        action: input.action,
        resourceId: input.resourceId,
        ipAddress: req.ip,
    });
    return sendSuccess(res, authorization, "Acción autorizada por tiempo limitado.");
});