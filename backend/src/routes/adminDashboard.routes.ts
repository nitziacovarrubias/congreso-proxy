import { Router } from "express";
import { prisma } from "../db/prisma.js";
import { requireAdmin } from "../middleware/auth.js";
import { sendSuccess } from "../utils/api.js";
import { getActiveEvent } from "../services/registration.service.js";

export const adminDashboardRouter = Router();
adminDashboardRouter.use(requireAdmin);

adminDashboardRouter.get("/summary", async (_req, res) => {
    const event = await getActiveEvent();
    const [
        totalRegistrations,
        pendingContact,
        paymentPending,
        confirmed,
        badges,
        attendanceRecords,
        openSession,
    ] = await prisma.$transaction([
        prisma.registration.count({ where: { eventId: event.id, deletedAt: null } }),
        prisma.registration.count({ where: { eventId: event.id, deletedAt: null, status: "PENDING_CONTACT" } }),
        prisma.registration.count({
            where: { eventId: event.id, deletedAt: null, status: { in: ["PAYMENT_PENDING", "PAYMENT_REVIEW"] } },
        }),
        prisma.registration.count({ where: { eventId: event.id, deletedAt: null, status: "CONFIRMED" } }),
        prisma.badge.count({ where: { registration: { eventId: event.id, deletedAt: null }, status: "ACTIVE" } }),
        prisma.attendanceRecord.count({ where: { registration: { eventId: event.id } } }),
        prisma.attendanceSession.findFirst({
            where: { eventId: event.id, status: "OPEN" },
            include: { _count: { select: { records: true } } },
        }),
    ]);

    const packageGroups = await prisma.registration.groupBy({
        by: ["packageId"],
        where: { eventId: event.id, deletedAt: null },
        orderBy: { packageId: "asc" },
        _count: { id: true },
    });

    const packageMap = new Map(event.packages.map((item) => [item.id, item]));
    const packageDistribution = packageGroups.map((group) => ({
        packageId: group.packageId,
        name: packageMap.get(group.packageId)?.name ?? "Paquete",
        color: packageMap.get(group.packageId)?.color ?? "#2563a8",
        count: group._count.id,
    }));

    return sendSuccess(res, {
        totalRegistrations,
        pendingContact,
        paymentPending,
        confirmed,
        badges,
        attendanceRecords,
        openSession,
        packageDistribution,
    });
});