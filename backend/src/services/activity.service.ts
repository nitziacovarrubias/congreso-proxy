import { type ActivityType, Prisma } from "@prisma/client";
import { prisma } from "../db/prisma.js";
import { AppError } from "../utils/errors.js";
import { getActiveEvent } from "./registration.service.js";
import { writeAudit } from "./audit.service.js";

export function packageEntitlements(packageSlug: string) {
  const slug = packageSlug.toLowerCase();
  if (slug === "byte") return { workshop: false, visit: false, exclusive: false };
  if (slug === "kilobyte") return { workshop: true, visit: false, exclusive: false };
  if (slug.includes("megabyte")) return { workshop: false, visit: false, exclusive: false };
  if (slug.includes("gigabyte")) return { workshop: true, visit: true, exclusive: true };
  return { workshop: true, visit: true, exclusive: false };
}

export async function validateAssignments(input: {
  eventId: string;
  packageSlug: string;
  workshopId?: string | null;
  visitId?: string | null;
}) {
  const entitlement = packageEntitlements(input.packageSlug);
  if ((!entitlement.workshop && input.workshopId) || (!entitlement.visit && input.visitId)) {
    throw new AppError(400, "ACTIVITY_NOT_INCLUDED", "La actividad seleccionada no está incluida en este paquete.");
  }
  if (entitlement.exclusive && input.workshopId && input.visitId) {
    throw new AppError(400, "ACTIVITY_SELECTION_EXCLUSIVE", "El paquete Gigabyte permite elegir un taller o una visita industrial, no ambos.");
  }
  const ids = [input.workshopId, input.visitId].filter(Boolean) as string[];
  if (!ids.length) return;
  const found = await prisma.activity.findMany({ where: { id: { in: ids }, eventId: input.eventId, isActive: true } });
  const workshop = input.workshopId ? found.find((item) => item.id === input.workshopId && item.type === "WORKSHOP") : undefined;
  const visit = input.visitId ? found.find((item) => item.id === input.visitId && item.type === "VISIT") : undefined;
  if ((input.workshopId && !workshop) || (input.visitId && !visit)) {
    throw new AppError(400, "INVALID_ACTIVITY", "El taller o visita seleccionado no está disponible.");
  }
}

// La fila bloqueada evita que dos pagos simultáneos ocupen la última plaza.
export async function validateHighSchoolWorkshopCapacity(tx: Prisma.TransactionClient, input: {
  packageSlug: string; workshopId?: string | null; registrationId: string;
}) {
  if (input.packageSlug.toLowerCase() !== "kilobyte" || !input.workshopId) return;
  await tx.$queryRaw`SELECT "id" FROM "Activity" WHERE "id" = ${input.workshopId} FOR UPDATE`;
  const workshop = await tx.activity.findUniqueOrThrow({ where: { id: input.workshopId } });
  const assigned = await tx.registration.count({ where: {
    workshopId: input.workshopId, deletedAt: null, id: { not: input.registrationId },
  } });
  if (assigned >= workshop.capacity) throw new AppError(409, "ACTIVITY_FULL", "El taller seleccionado ya no tiene cupo.");
}

export async function listActivities(type?: ActivityType, includeInactive = true) {
  const event = await getActiveEvent();
  const items = await prisma.activity.findMany({
    where: { eventId: event.id, ...(type ? { type } : {}), ...(includeInactive ? {} : { isActive: true }) },
    orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
    include: {
      _count: { select: { workshopRegistrations: true, visitRegistrations: true, attendanceSessions: true } },
    },
  });
  return items.map((item) => ({
    ...item,
    assignedCount: item.type === "WORKSHOP" ? item._count.workshopRegistrations : item._count.visitRegistrations,
  }));
}

export async function createActivity(input: {
  type: ActivityType;
  data: { name: string; location?: string | null; capacity: number; startsAt?: string | null; endsAt?: string | null; isActive: boolean; displayOrder: number };
  adminId: string;
  ipAddress?: string;
}) {
  const event = await getActiveEvent();
  const activity = await prisma.activity.create({ data: {
    eventId: event.id, type: input.type, name: input.data.name.trim(), location: input.data.location?.trim() || null,
    capacity: input.data.capacity, startsAt: input.data.startsAt ? new Date(input.data.startsAt) : null,
    endsAt: input.data.endsAt ? new Date(input.data.endsAt) : null, isActive: input.data.isActive, displayOrder: input.data.displayOrder,
  }});
  await writeAudit(prisma, { adminId: input.adminId, action: "ACTIVITY_CREATED", entityType: "Activity", entityId: activity.id, metadata: { type: activity.type, name: activity.name }, ipAddress: input.ipAddress });
  return activity;
}

export async function updateActivity(input: { id: string; data: Record<string, unknown>; adminId: string; ipAddress?: string }) {
  const current = await prisma.activity.findUnique({ where: { id: input.id } });
  if (!current) throw new AppError(404, "ACTIVITY_NOT_FOUND", "No se encontró la actividad.");
  const data: Prisma.ActivityUpdateInput = {
    ...(typeof input.data.name === "string" ? { name: input.data.name.trim() } : {}),
    ...(Object.hasOwn(input.data, "location") ? { location: typeof input.data.location === "string" ? input.data.location.trim() || null : null } : {}),
    ...(typeof input.data.capacity === "number" ? { capacity: input.data.capacity } : {}),
    ...(Object.hasOwn(input.data, "startsAt") ? { startsAt: input.data.startsAt ? new Date(String(input.data.startsAt)) : null } : {}),
    ...(Object.hasOwn(input.data, "endsAt") ? { endsAt: input.data.endsAt ? new Date(String(input.data.endsAt)) : null } : {}),
    ...(typeof input.data.isActive === "boolean" ? { isActive: input.data.isActive } : {}),
    ...(typeof input.data.displayOrder === "number" ? { displayOrder: input.data.displayOrder } : {}),
  };
  const updated = await prisma.activity.update({ where: { id: input.id }, data });
  await writeAudit(prisma, { adminId: input.adminId, action: "ACTIVITY_UPDATED", entityType: "Activity", entityId: input.id, metadata: { changedFields: Object.keys(input.data) }, ipAddress: input.ipAddress });
  return updated;
}
