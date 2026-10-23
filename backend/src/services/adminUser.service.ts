import type { AdminPermission } from "@prisma/client";
import { assignablePermissions, effectivePermissions } from "../auth/permissions.js";
import { prisma } from "../db/prisma.js";
import { AppError } from "../utils/errors.js";
import { consumeProtectedAction } from "./actionAuthorization.service.js";
import { writeAudit } from "./audit.service.js";

const accountSelect = {
    id: true,
    username: true,
    email: true,
    fullName: true,
    phone: true,
    role: true,
    extraPermissions: true,
    isActive: true,
    lastLoginAt: true,
} as const;

function serializeAccount<T extends {
    role: Parameters<typeof effectivePermissions>[0];
    extraPermissions: AdminPermission[];
}>(account: T) {
    return {
        ...account,
        basePermissions: effectivePermissions(account.role),
        permissions: effectivePermissions(account.role, account.extraPermissions),
    };
}

export async function listAdminUsers() {
    const users = await prisma.adminUser.findMany({
        select: accountSelect,
        orderBy: [{ isActive: "desc" }, { fullName: "asc" }],
    });
    return {
        users: users.map(serializeAccount),
        assignablePermissions,
    };
}

export async function updateAdminUserPermissions(input: {
    id: string;
    extraPermissions: AdminPermission[];
    adminId: string;
    authorization?: string;
    ipAddress?: string;
}) {
    await consumeProtectedAction({
        token: input.authorization,
        adminId: input.adminId,
        action: "MANAGE_USER_PERMISSIONS",
        resourceId: input.id,
    });

    const target = await prisma.adminUser.findUnique({ where: { id: input.id }, select: accountSelect });
    if (!target) throw new AppError(404, "ADMIN_USER_NOT_FOUND", "No se encontró la cuenta administrativa.");

    const allowed = new Set<AdminPermission>(assignablePermissions as readonly AdminPermission[]);
    const requested = [...new Set(input.extraPermissions)];
    if (requested.some((permission) => !allowed.has(permission))) {
        throw new AppError(400, "PERMISSION_NOT_ASSIGNABLE", "Uno de los permisos seleccionados no puede asignarse manualmente.");
    }

    return prisma.$transaction(async (tx) => {
        const updated = await tx.adminUser.update({
            where: { id: input.id },
            data: { extraPermissions: requested },
            select: accountSelect,
        });
        await writeAudit(tx, {
            adminId: input.adminId,
            action: "ADMIN_USER_PERMISSIONS_UPDATED",
            entityType: "AdminUser",
            entityId: input.id,
            metadata: {
                username: target.username,
                previousExtraPermissions: target.extraPermissions,
                extraPermissions: requested,
            },
            ipAddress: input.ipAddress,
        });
        return serializeAccount(updated);
    });
}
