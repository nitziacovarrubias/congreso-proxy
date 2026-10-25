import { randomUUID } from "node:crypto";
import { Prisma, type AttendanceSource, type AttendanceType } from "@prisma/client";
import { prisma } from "../db/prisma.js";
import { AppError } from "../utils/errors.js";
import { writeAudit } from "./audit.service.js";
import { getActiveEvent } from "./registration.service.js";
import { sha256 } from "../utils/crypto.js";

// Shared lock order for scan, edit, close and delete prevents changing an activity
// after its first scan or accepting a scan after a concurrent deletion.
async function lockSession(tx: Prisma.TransactionClient, id: string) {
  await tx.$queryRaw`SELECT "id" FROM "AttendanceSession" WHERE "id" = ${id} FOR UPDATE`;
  const session = await tx.attendanceSession.findFirst({ where: { id, deletedAt: null }, include: { activity: true } });
  if (!session) throw new AppError(404, "ATTENDANCE_SESSION_NOT_FOUND", "No se encontró la asistencia.");
  return session;
}

export async function getAttendanceSession(id: string) {
  const session = await prisma.attendanceSession.findFirst({ where: { id, deletedAt: null }, include: { activity: true, _count: { select: { records: true } } } });
  if (!session) throw new AppError(404, "ATTENDANCE_SESSION_NOT_FOUND", "No se encontró la asistencia.");
  return session;
}

export function participantSearch(q: string): Prisma.RegistrationWhereInput {
  const words = q.trim().split(/\s+/).filter(Boolean);
  return { AND: words.map((word) => ({ OR: [
    { firstName: { contains: word, mode: "insensitive" } },
    { lastName: { contains: word, mode: "insensitive" } },
    { secondLastName: { contains: word, mode: "insensitive" } },
    { folio: { contains: word, mode: "insensitive" } },
    { packageNameSnapshot: { contains: word, mode: "insensitive" } },
  ] })) };
}

export async function searchAttendanceParticipants(sessionId: string, q: string) {
  const session = await getAttendanceSession(sessionId);
  if (session.status !== "OPEN") throw new AppError(409, "ATTENDANCE_CLOSED", "Esta asistencia ya está finalizada.");
  if (q.trim().length < 2) return { items: [], hasMore: false };
  const participants = await prisma.registration.findMany({
    where: {
      eventId: session.eventId, deletedAt: null, financialStatus: "PAID", badge: { is: { status: "ACTIVE" } },
      ...(session.type === "WORKSHOP" ? { workshopId: session.activityId } : {}),
      ...(session.type === "VISIT" ? { visitId: session.activityId } : {}),
      ...participantSearch(q),
    },
    orderBy: [{ firstName: "asc" }, { lastName: "asc" }, { id: "asc" }], take: 21,
    select: { id: true, folio: true, firstName: true, lastName: true, secondLastName: true, packageNameSnapshot: true,
      attendanceRecords: { where: { attendanceSessionId: sessionId }, select: { id: true }, take: 1 } },
  });
  return { hasMore: participants.length > 20, items: participants.slice(0, 20).map((participant) => ({
    id: participant.id, folio: participant.folio,
    fullName: [participant.firstName, participant.lastName, participant.secondLastName].filter(Boolean).join(" "),
    package: participant.packageNameSnapshot, alreadyRegistered: participant.attendanceRecords.length > 0,
  })) };
}

export async function updateAttendanceSession(input: {
  sessionId: string; name: string; description?: string | null; type: AttendanceType;
  activityId?: string | null; responsibleName: string; adminId: string; ipAddress?: string;
  startedAt?: string;
}) {
  return prisma.$transaction(async (tx) => {
    const previous = await lockSession(tx, input.sessionId);
    const startedAt = input.startedAt === undefined ? previous.startedAt : new Date(input.startedAt);
    if (startedAt.getTime() !== previous.startedAt.getTime() &&
      await tx.attendanceRecord.count({ where: { attendanceSessionId: previous.id } })) {
      throw new AppError(409, "ATTENDANCE_DATE_LOCKED", "No se puede cambiar la fecha y hora de una asistencia que ya tiene registros.");
    }
    const activityId = input.type === "EVENT" ? null : input.activityId || null;
    if (input.type !== previous.type || activityId !== previous.activityId) {
      if (await tx.attendanceRecord.count({ where: { attendanceSessionId: previous.id } })) {
        throw new AppError(409, "ATTENDANCE_ACTIVITY_LOCKED", "No se puede cambiar el tipo ni la actividad de una asistencia que ya tiene registros.");
      }
    }
    if (input.type !== "EVENT") {
      if (!activityId) throw new AppError(400, "ACTIVITY_REQUIRED", "Selecciona el taller o visita correspondiente.");
      const activity = await tx.activity.findFirst({ where: { id: activityId, eventId: previous.eventId, type: input.type } });
      if (!activity || (!activity.isActive && activityId !== previous.activityId)) {
        throw new AppError(400, "INVALID_ACTIVITY", "La actividad seleccionada no está disponible.");
      }
    }
    const session = await tx.attendanceSession.update({ where: { id: previous.id }, data: {
      name: input.name.trim(), description: input.description?.trim() || null,
      responsibleName: input.responsibleName.trim(), type: input.type, activityId, startedAt,
    }, include: { activity: true, _count: { select: { records: true } } } });
    const details = (value: typeof previous) => ({ name: value.name, description: value.description,
      type: value.type, activityId: value.activityId, responsibleName: value.responsibleName, startedAt: value.startedAt.toISOString() });
    await writeAudit(tx, { adminId: input.adminId, action: "ATTENDANCE_SESSION_UPDATED", entityType: "AttendanceSession", entityId: session.id,
      metadata: { before: details(previous), after: details(session) }, ipAddress: input.ipAddress });
    return session;
  });
}

export async function deleteAttendanceSession(input: { sessionId: string; adminId: string; authorization?: string; ipAddress?: string }) {
  return prisma.$transaction(async (tx) => {
    const admin = await tx.adminUser.findUnique({ where: { id: input.adminId }, select: { role: true, isActive: true } });
    if (!admin?.isActive || admin.role !== "SUPER_ADMIN") {
      throw new AppError(403, "PERMISSION_DENIED", "Solo el administrador general puede eliminar asistencias.");
    }
    const previous = await lockSession(tx, input.sessionId);
    if (!input.authorization) throw new AppError(403, "ACTION_AUTHORIZATION_REQUIRED", "Confirma esta acción con la contraseña de tu cuenta.");
    const now = new Date();
    const authorization = await tx.actionAuthorization.updateMany({
      where: { tokenHash: sha256(input.authorization), adminId: input.adminId, action: "DELETE_ATTENDANCE_SESSION",
        resourceId: previous.id, usedAt: null, expiresAt: { gt: now } }, data: { usedAt: now },
    });
    if (!authorization.count) throw new AppError(403, "ACTION_AUTHORIZATION_INVALID", "La autorización expiró, ya fue utilizada o no corresponde a esta acción.");
    const session = await tx.attendanceSession.update({ where: { id: previous.id }, data: { deletedAt: now,
      ...(previous.status === "OPEN" ? { status: "CLOSED", endedAt: now, closedByAdminId: input.adminId } : {}) } });
    const recordCount = await tx.attendanceRecord.count({ where: { attendanceSessionId: session.id } });
    await writeAudit(tx, { adminId: input.adminId, action: "ATTENDANCE_SESSION_DELETED", entityType: "AttendanceSession", entityId: session.id,
      metadata: { name: previous.name, type: previous.type, activityId: previous.activityId, responsibleName: previous.responsibleName,
        previousStatus: previous.status, deletedAt: now.toISOString(), preservedRecords: recordCount }, ipAddress: input.ipAddress });
    return { id: session.id, deletedAt: session.deletedAt };
  });
}

export async function openAttendanceSession(input: {
  name: string; description?: string | null; type: AttendanceType; activityId?: string | null; responsibleName: string; adminId: string; ipAddress?: string;
  startedAt?: string;
}) {
  const event = await getActiveEvent();
  let activityId: string | null = null;
  if (input.type !== "EVENT") {
    if (!input.activityId) throw new AppError(400, "ACTIVITY_REQUIRED", "Selecciona el taller o visita correspondiente.");
    const activity = await prisma.activity.findFirst({ where: { id: input.activityId, eventId: event.id, type: input.type, isActive: true } });
    if (!activity) throw new AppError(400, "INVALID_ACTIVITY", "La actividad seleccionada no está disponible.");
    activityId = activity.id;
  }
  return prisma.$transaction(async (tx) => {
    const session = await tx.attendanceSession.create({ data: {
      eventId: event.id, name: input.name.trim(), description: input.description?.trim() || null, type: input.type,
      activityId, responsibleName: input.responsibleName.trim(), createdByAdminId: input.adminId,
      ...(input.startedAt === undefined ? {} : { startedAt: new Date(input.startedAt) }),
    } });
    await writeAudit(tx, { adminId: input.adminId, action: "ATTENDANCE_SESSION_OPENED", entityType: "AttendanceSession", entityId: session.id, metadata: { name: session.name, type: session.type, activityId, responsibleName: session.responsibleName, startedAt: session.startedAt.toISOString() }, ipAddress: input.ipAddress });
    return session;
  });
}

export async function closeAttendanceSession(input: { sessionId: string; adminId: string; ipAddress?: string }) {
  return prisma.$transaction(async (tx) => {
    await lockSession(tx, input.sessionId);
    const result = await tx.attendanceSession.updateMany({ where: { id: input.sessionId, status: "OPEN", deletedAt: null }, data: { status: "CLOSED", endedAt: new Date(), closedByAdminId: input.adminId } });
    if (!result.count) throw new AppError(409, "ATTENDANCE_NOT_OPEN", "La asistencia ya está finalizada o no existe.");
    const session = await tx.attendanceSession.findUniqueOrThrow({ where: { id: input.sessionId } });
    await writeAudit(tx, { adminId: input.adminId, action: "ATTENDANCE_SESSION_CLOSED", entityType: "AttendanceSession", entityId: session.id, metadata: { name: session.name, endedAt: session.endedAt?.toISOString() }, ipAddress: input.ipAddress });
    return session;
  });
}

type InsertedAttendance = { id: string; scannedAt: Date };

export async function scanAttendance(input: { sessionId: string; qrToken?: string; folio?: string; registrationId?: string; source: AttendanceSource; adminId: string; ipAddress?: string }) {
  return prisma.$transaction(async (tx) => {
    const session = await lockSession(tx, input.sessionId);
    if (session.status !== "OPEN") throw new AppError(409, "ATTENDANCE_CLOSED", "Esta asistencia ya está finalizada.");
    const badge = await tx.badge.findFirst({
      where: input.qrToken ? { qrToken: input.qrToken } : input.registrationId ? { registrationId: input.registrationId } : { registration: { folio: { equals: input.folio, mode: "insensitive" } } },
      include: { registration: { include: { package: true, workshop: true, visit: true } } },
    });
    if (!badge) throw new AppError(404, "QR_NOT_FOUND", "El código no pertenece a un carnet válido.");
    if (badge.registration.eventId !== session.eventId) throw new AppError(403, "EVENT_ACCESS_DENIED", "El carnet no corresponde al evento de esta asistencia.");
    if (badge.status !== "ACTIVE") throw new AppError(403, "BADGE_REVOKED", "Este carnet está revocado.");
    if (badge.registration.financialStatus !== "PAID" || badge.registration.deletedAt) throw new AppError(403, "REGISTRATION_NOT_CONFIRMED", "El participante no cuenta con un pago confirmado.");

    if (session.type === "WORKSHOP" && badge.registration.workshopId !== session.activityId) {
      const allowed = badge.registration.workshop ? `Taller permitido: ${badge.registration.workshop.name}.` : "Este paquete no tiene un taller asignado.";
      throw new AppError(403, "ACTIVITY_ACCESS_DENIED", `No puede ingresar a este taller. ${allowed}`, { allowedActivities: badge.registration.workshop ? [badge.registration.workshop] : [] });
    }
    if (session.type === "VISIT" && badge.registration.visitId !== session.activityId) {
      const allowed = badge.registration.visit ? `Visita permitida: ${badge.registration.visit.name}.` : "Este paquete no tiene una visita asignada.";
      throw new AppError(403, "ACTIVITY_ACCESS_DENIED", `No puede ingresar a esta visita. ${allowed}`, { allowedActivities: badge.registration.visit ? [badge.registration.visit] : [] });
    }

    const id = randomUUID();
    const inserted = await tx.$queryRaw<InsertedAttendance[]>`
      INSERT INTO "AttendanceRecord" ("id", "attendanceSessionId", "registrationId", "badgeId", "scannedAt", "scannedByAdminId", "source", "createdAt")
      VALUES (${id}, ${session.id}, ${badge.registrationId}, ${badge.id}, NOW(), ${input.adminId}, ${input.source}::"AttendanceSource", NOW())
      ON CONFLICT ("attendanceSessionId", "registrationId") DO NOTHING RETURNING "id", "scannedAt"
    `;
    const participant = { id: badge.registration.id, folio: badge.registration.folio, fullName: [badge.registration.firstName, badge.registration.lastName, badge.registration.secondLastName].filter(Boolean).join(" "), package: badge.registration.packageNameSnapshot };
    if (!inserted.length) {
      const existing = await tx.attendanceRecord.findUniqueOrThrow({ where: { attendanceSessionId_registrationId: { attendanceSessionId: session.id, registrationId: badge.registrationId } } });
      return { status: "ALREADY_REGISTERED" as const, participant, scannedAt: existing.scannedAt, session };
    }
    await writeAudit(tx, { adminId: input.adminId, action: "ATTENDANCE_RECORDED", entityType: "AttendanceRecord", entityId: inserted[0]!.id, metadata: { sessionId: session.id, registrationId: badge.registrationId, source: input.source }, ipAddress: input.ipAddress });
    return { status: "REGISTERED" as const, participant, scannedAt: inserted[0]!.scannedAt, session };
  });
}
