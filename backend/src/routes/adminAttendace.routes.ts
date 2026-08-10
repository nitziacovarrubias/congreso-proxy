import { Router } from "express";
import { prisma } from "../db/prisma.js";
import { requireAdmin } from "../middleware/auth.js";
import { requireCsrf } from "../middleware/csrf.js";
import { closeAttendanceSession, openAttendanceSession, scanAttendance } from "../services/attendance.service.js";
import { sendSuccess } from "../utils/api.js";
import { csvCell } from "../utils/text.js";
import { AppError, requiredParam } from "../utils/errors.js";
import { attendanceScanSchema, attendanceSessionSchema, paginationSchema } from "../validators/schemas.js";

export const adminAttendanceRouter = Router();
adminAttendanceRouter.use(requireAdmin);

adminAttendanceRouter.get("/", async (_req, res) => {
    const sessions = await prisma.attendanceSession.findMany({
        orderBy: { startedAt: "desc" },
        include: {
            _count: { select: { records: true } },
            createdByAdmin: { select: { email: true } },
            closedByAdmin: { select: { email: true } },
        },
    });
    return sendSuccess(res, sessions);
});

adminAttendanceRouter.post("/", requireCsrf, async (req, res) => {
    const input = attendanceSessionSchema.parse(req.body);
    const session = await openAttendanceSession({ ...input, adminId: req.admin!.id, ipAddress: req.ip });
    return sendSuccess(res, session, "Asistencia iniciada.", 201);
});

adminAttendanceRouter.get("/:id", async (req, res) => {
    const id = requiredParam(req.params.id);
    const session = await prisma.attendanceSession.findUnique({
        where: { id },
        include: { _count: { select: { records: true } } },
    });
    if (!session) throw new AppError(404, "ATTENDANCE_SESSION_NOT_FOUND", "No se encontró la asistencia.");
    return sendSuccess(res, session);
});

adminAttendanceRouter.post("/:id/scan", requireCsrf, async (req, res) => {
    const id = requiredParam(req.params.id);
    const input = attendanceScanSchema.parse(req.body);
    const result = await scanAttendance({
        sessionId: id,
        qrToken: input.qrToken,
        folio: input.folio,
        source: input.source,
        adminId: req.admin!.id,
        ipAddress: req.ip,
    });
    return sendSuccess(
        res,
        result,
        result.status === "ALREADY_REGISTERED" ? "La asistencia ya estaba registrada." : "Asistencia registrada.",
        result.status === "ALREADY_REGISTERED" ? 200 : 201,
    );
});

adminAttendanceRouter.post("/:id/close", requireCsrf, async (req, res) => {
    const session = await closeAttendanceSession({ sessionId: requiredParam(req.params.id), adminId: req.admin!.id, ipAddress: req.ip });
    return sendSuccess(res, session, "Asistencia finalizada.");
});

async function attendanceRecords(id: string, q?: string, page = 1, pageSize = 50) {
    const where = {
        attendanceSessionId: id,
        ...(q
            ? {
                registration: {
                    OR: [
                        { firstName: { contains: q, mode: "insensitive" as const } },
                        { lastName: { contains: q, mode: "insensitive" as const } },
                        { folio: { contains: q, mode: "insensitive" as const } },
                        { packageNameSnapshot: { contains: q, mode: "insensitive" as const } },
                    ],
                },
            }
            : {}),
    };
    const [total, items] = await prisma.$transaction([
        prisma.attendanceRecord.count({ where }),
        prisma.attendanceRecord.findMany({
            where,
            orderBy: { scannedAt: "desc" },
            skip: (page - 1) * pageSize,
            take: pageSize,
            include: {
                registration: {
                    select: {
                        id: true,
                        folio: true,
                        firstName: true,
                        lastName: true,
                        secondLastName: true,
                        packageNameSnapshot: true,
                    },
                },
                scannedByAdmin: { select: { email: true } },
            },
        }),
    ]);
    return { items, pagination: { page, pageSize, total, totalPages: Math.ceil(total / pageSize) } };
}

adminAttendanceRouter.get("/:id/records", async (req, res) => {
    const { page, pageSize } = paginationSchema.parse(req.query);
    const q = typeof req.query.q === "string" ? req.query.q.trim() : undefined;
    return sendSuccess(res, await attendanceRecords(requiredParam(req.params.id), q, page, pageSize));
});

adminAttendanceRouter.get("/:id/export", async (req, res) => {
    const id = requiredParam(req.params.id);
    const result = await attendanceRecords(id, undefined, 1, 10000);
    const header = ["Folio", "Nombre", "Paquete", "Hora", "Origen", "Escaneado por"];
    const rows = result.items.map((record) => [
        record.registration.folio,
        [record.registration.firstName, record.registration.lastName, record.registration.secondLastName].filter(Boolean).join(" "),
        record.registration.packageNameSnapshot,
        record.scannedAt.toISOString(),
        record.source,
        record.scannedByAdmin?.email,
    ]);
    const csv = `\uFEFF${[header, ...rows].map((row) => row.map(csvCell).join(",")).join("\n")}`;
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Content-Disposition", `attachment; filename="asistencia-${id}.csv"`);
    return res.send(csv);
});