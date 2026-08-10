import { randomUUID } from "node:crypto";
import { Prisma, type AttendanceSource } from "@prisma/client";
import { prisma } from "../db/prisma.js";
import { AppError } from "../utils/errors.js";
import { writeAudit } from "./audit.service.js";
import { getActiveEvent } from "./registration.service.js";

export async function openAttendanceSession(input: {
    name: string;
    description?: string | null;
    adminId: string;
    ipAddress?: string;
}) {
    const event = await getActiveEvent();
    try {
        return await prisma.$transaction(
            async (tx) => {
                const existing = await tx.attendanceSession.findFirst({
                    where: { eventId: event.id, status: "OPEN" },
                    select: { id: true, name: true, startedAt: true },
                });
                if (existing) {
                    throw new AppError(409, "ATTENDANCE_ALREADY_OPEN", `Ya está abierta la asistencia “${existing.name}”.`, existing);
                }

                const session = await tx.attendanceSession.create({
                    data: {
                        eventId: event.id,
                        name: input.name.trim(),
                        description: input.description?.trim() || null,
                        createdByAdminId: input.adminId,
                    },
                });
                await writeAudit(tx, {
                    adminId: input.adminId,
                    action: "ATTENDANCE_SESSION_OPENED",
                    entityType: "AttendanceSession",
                    entityId: session.id,
                    metadata: { name: session.name },
                    ipAddress: input.ipAddress,
                });
                return session;
            },
            { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
        );
    } catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
            throw new AppError(409, "ATTENDANCE_ALREADY_OPEN", "Ya existe una asistencia abierta.");
        }
        throw error;
    }
}

export async function closeAttendanceSession(input: { sessionId: string; adminId: string; ipAddress?: string }) {
    return prisma.$transaction(async (tx) => {
        const result = await tx.attendanceSession.updateMany({
            where: { id: input.sessionId, status: "OPEN" },
            data: { status: "CLOSED", endedAt: new Date(), closedByAdminId: input.adminId },
        });
        if (!result.count) throw new AppError(409, "ATTENDANCE_NOT_OPEN", "La asistencia ya está finalizada o no existe.");
        const session = await tx.attendanceSession.findUniqueOrThrow({ where: { id: input.sessionId } });
        await writeAudit(tx, {
            adminId: input.adminId,
            action: "ATTENDANCE_SESSION_CLOSED",
            entityType: "AttendanceSession",
            entityId: session.id,
            metadata: { name: session.name, endedAt: session.endedAt?.toISOString() },
            ipAddress: input.ipAddress,
        });
        return session;
    });
}

type InsertedAttendance = { id: string; scannedAt: Date };

export async function scanAttendance(input: {
    sessionId: string;
    qrToken?: string;
    folio?: string;
    source: AttendanceSource;
    adminId: string;
    ipAddress?: string;
}) {
    return prisma.$transaction(async (tx) => {
        const session = await tx.attendanceSession.findUnique({ where: { id: input.sessionId } });
        if (!session) throw new AppError(404, "ATTENDANCE_SESSION_NOT_FOUND", "No se encontró la asistencia.");
        if (session.status !== "OPEN") throw new AppError(409, "ATTENDANCE_CLOSED", "Esta asistencia ya está finalizada.");

        const badge = await tx.badge.findFirst({
            where: input.qrToken
                ? { qrToken: input.qrToken }
                : { registration: { folio: { equals: input.folio, mode: "insensitive" } } },
            include: {
                registration: {
                    include: { package: true },
                },
            },
        });
        if (!badge) throw new AppError(404, "QR_NOT_FOUND", "El código no pertenece a un carnet válido.");
        if (badge.status !== "ACTIVE") throw new AppError(403, "BADGE_REVOKED", "Este carnet está revocado.");
        if (badge.registration.status !== "CONFIRMED" || badge.registration.deletedAt) {
            throw new AppError(403, "REGISTRATION_NOT_CONFIRMED", "El participante no está confirmado.");
        }

        const id = randomUUID();
        const inserted = await tx.$queryRaw<InsertedAttendance[]>`
      INSERT INTO "AttendanceRecord" (
        "id", "attendanceSessionId", "registrationId", "badgeId",
        "scannedAt", "scannedByAdminId", "source", "createdAt"
      ) VALUES (
        ${id}, ${session.id}, ${badge.registrationId}, ${badge.id},
        NOW(), ${input.adminId}, ${input.source}::"AttendanceSource", NOW()
      )
      ON CONFLICT ("attendanceSessionId", "registrationId") DO NOTHING
      RETURNING "id", "scannedAt"
    `;

        const participant = {
            id: badge.registration.id,
            folio: badge.registration.folio,
            fullName: [badge.registration.firstName, badge.registration.lastName, badge.registration.secondLastName].filter(Boolean).join(" "),
            package: badge.registration.packageNameSnapshot,
        };

        if (!inserted.length) {
            const existing = await tx.attendanceRecord.findUniqueOrThrow({
                where: {
                    attendanceSessionId_registrationId: {
                        attendanceSessionId: session.id,
                        registrationId: badge.registrationId,
                    },
                },
            });
            return { status: "ALREADY_REGISTERED" as const, participant, scannedAt: existing.scannedAt, session };
        }

        await writeAudit(tx, {
            adminId: input.adminId,
            action: "ATTENDANCE_RECORDED",
            entityType: "AttendanceRecord",
            entityId: inserted[0]!.id,
            metadata: { sessionId: session.id, registrationId: badge.registrationId, source: input.source },
            ipAddress: input.ipAddress,
        });
        return { status: "REGISTERED" as const, participant, scannedAt: inserted[0]!.scannedAt, session };
    });
}