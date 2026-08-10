import bcrypt from "bcrypt";
import type { ProtectedAction } from "@prisma/client";
import { prisma } from "../db/prisma.js";
import { AppError } from "../utils/errors.js";
import { randomToken, sha256 } from "../utils/crypto.js";
import { writeAudit } from "./audit.service.js";

const AUTHORIZATION_TTL_MS = 3 * 60 * 1000;

export async function authorizeProtectedAction(input: {
    adminId: string;
    pin: string;
    action: ProtectedAction;
    resourceId: string;
    ipAddress?: string;
}) {
    const admin = await prisma.adminUser.findUnique({ where: { id: input.adminId } });
    if (!admin?.isActive || !(await bcrypt.compare(input.pin, admin.pinHash))) {
        await writeAudit(prisma, {
            adminId: input.adminId,
            action: "PIN_VALIDATION_FAILED",
            entityType: "ProtectedAction",
            entityId: input.resourceId,
            metadata: { requestedAction: input.action },
            ipAddress: input.ipAddress,
        });
        throw new AppError(401, "INVALID_PIN", "El NIP no es correcto.");
    }

    const rawToken = randomToken();
    const authorization = await prisma.actionAuthorization.create({
        data: {
            adminId: input.adminId,
            tokenHash: sha256(rawToken),
            action: input.action,
            resourceId: input.resourceId,
            expiresAt: new Date(Date.now() + AUTHORIZATION_TTL_MS),
        },
    });

    return { token: rawToken, expiresAt: authorization.expiresAt };
}

export async function consumeProtectedAction(input: {
    token?: string;
    adminId: string;
    action: ProtectedAction;
    resourceId: string;
}) {
    if (!input.token) {
        throw new AppError(403, "ACTION_AUTHORIZATION_REQUIRED", "Confirma esta acción con el NIP administrativo.");
    }

    return prisma.$transaction(async (tx) => {
        const authorization = await tx.actionAuthorization.findUnique({
            where: { tokenHash: sha256(input.token as string) },
        });

        if (
            !authorization ||
            authorization.adminId !== input.adminId ||
            authorization.action !== input.action ||
            authorization.resourceId !== input.resourceId ||
            authorization.usedAt ||
            authorization.expiresAt <= new Date()
        ) {
            throw new AppError(403, "ACTION_AUTHORIZATION_INVALID", "La autorización expiró, ya fue utilizada o no corresponde a esta acción.");
        }

        return tx.actionAuthorization.update({
            where: { id: authorization.id },
            data: { usedAt: new Date() },
        });
    });
}