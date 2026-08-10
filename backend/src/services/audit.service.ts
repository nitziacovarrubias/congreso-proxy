import type { Prisma } from "@prisma/client";

type AuditInput = {
    adminId?: string | null;
    action: string;
    entityType: string;
    entityId?: string | null;
    metadata?: Prisma.InputJsonValue;
    ipAddress?: string | null;
};

export async function writeAudit(db: any, input: AuditInput) {
    return db.auditLog.create({
        data: {
            adminId: input.adminId ?? null,
            action: input.action,
            entityType: input.entityType,
            entityId: input.entityId ?? null,
            metadata: input.metadata,
            ipAddress: input.ipAddress?.slice(0, 100) ?? null,
        },
    });
}