import { Router } from "express";
import { prisma } from "../db/prisma.js";
import { requireAdmin, requirePermission } from "../middleware/auth.js";
import { requireCsrf } from "../middleware/csrf.js";
import { closeAttendanceSession, deleteAttendanceSession, getAttendanceSession, openAttendanceSession, participantSearch, scanAttendance, searchAttendanceParticipants, updateAttendanceSession } from "../services/attendance.service.js";
import { createStyledWorkbook } from "../services/excel.service.js";
import { sendSuccess } from "../utils/api.js";
import { requiredParam } from "../utils/errors.js";
import { attendanceScanSchema, attendanceSearchSchema, attendanceSessionSchema, paginationSchema } from "../validators/schemas.js";

export const adminAttendanceRouter = Router();
adminAttendanceRouter.use(requireAdmin, requirePermission("ATTENDANCE_MANAGE"));

adminAttendanceRouter.get("/", async (_req, res) => sendSuccess(res, await prisma.attendanceSession.findMany({
  where: { deletedAt: null },
  orderBy: { startedAt: "desc" }, include: { activity: true, _count: { select: { records: true } }, createdByAdmin: { select: { username: true, email: true, fullName: true } }, closedByAdmin: { select: { username: true, email: true, fullName: true } } },
})));
adminAttendanceRouter.post("/", requireCsrf, async (req, res) => {
  const input = attendanceSessionSchema.parse(req.body);
  return sendSuccess(res, await openAttendanceSession({ ...input, adminId: req.admin!.id, ipAddress: req.ip }), "Asistencia iniciada.", 201);
});
adminAttendanceRouter.get("/:id", async (req, res) => {
  return sendSuccess(res, await getAttendanceSession(requiredParam(req.params.id)));
});
adminAttendanceRouter.patch("/:id", requireCsrf, async (req, res) => {
  const input = attendanceSessionSchema.parse(req.body);
  return sendSuccess(res, await updateAttendanceSession({ ...input, sessionId: requiredParam(req.params.id), adminId: req.admin!.id, ipAddress: req.ip }), "Asistencia actualizada.");
});
adminAttendanceRouter.delete("/:id", requireCsrf, async (req, res) => {
  return sendSuccess(res, await deleteAttendanceSession({ sessionId: requiredParam(req.params.id), adminId: req.admin!.id,
    authorization: req.header("x-action-authorization"), ipAddress: req.ip }), "Asistencia eliminada. Los registros se conservaron de forma segura.");
});
adminAttendanceRouter.get("/:id/participants", requirePermission("SCANNER_USE"), async (req, res) => {
  const { q } = attendanceSearchSchema.parse(req.query);
  return sendSuccess(res, await searchAttendanceParticipants(requiredParam(req.params.id), q));
});
adminAttendanceRouter.post("/:id/scan", requirePermission("SCANNER_USE"), requireCsrf, async (req, res) => {
  const input = attendanceScanSchema.parse(req.body);
  const result = await scanAttendance({ sessionId: requiredParam(req.params.id), ...input, adminId: req.admin!.id, ipAddress: req.ip });
  return sendSuccess(res, result, result.status === "ALREADY_REGISTERED" ? "La asistencia ya estaba registrada." : "Asistencia registrada.", result.status === "ALREADY_REGISTERED" ? 200 : 201);
});
adminAttendanceRouter.post("/:id/close", requireCsrf, async (req, res) => sendSuccess(res, await closeAttendanceSession({ sessionId: requiredParam(req.params.id), adminId: req.admin!.id, ipAddress: req.ip }), "Asistencia finalizada."));

async function attendanceRecords(id: string, q?: string, page = 1, pageSize = 50) {
  await getAttendanceSession(id);
  const where = { attendanceSessionId: id, ...(q ? { registration: participantSearch(q) } : {}) };
  const [total, items] = await prisma.$transaction([
    prisma.attendanceRecord.count({ where }),
    prisma.attendanceRecord.findMany({ where, orderBy: [{ scannedAt: "desc" }, { id: "desc" }], skip: (page - 1) * pageSize, take: pageSize, include: {
      registration: { select: { id: true, folio: true, firstName: true, lastName: true, secondLastName: true, packageNameSnapshot: true, workshop: true, visit: true } },
      scannedByAdmin: { select: { username: true, email: true, fullName: true } },
    } }),
  ]);
  return { items, pagination: { page, pageSize, total, totalPages: Math.ceil(total / pageSize) } };
}
adminAttendanceRouter.get("/:id/records", async (req, res) => {
  const { page, pageSize } = paginationSchema.parse(req.query);
  const { q } = attendanceSearchSchema.parse(req.query);
  return sendSuccess(res, await attendanceRecords(requiredParam(req.params.id), q, page, pageSize));
});
adminAttendanceRouter.get("/:id/export", async (req, res) => {
  const id = requiredParam(req.params.id);
  const session = await getAttendanceSession(id);
  const result = await attendanceRecords(id, undefined, 1, 10000);
  const buffer = await createStyledWorkbook({
    title: session.name, subtitle: `${session.startedAt.toLocaleString("es-MX", { timeZone: "America/Hermosillo" })} · ${result.items.length} asistencias · Responsable: ${session.responsibleName}`,
    worksheetName: "Asistencia", columns: [
      { header: "Folio", key: "folio", width: 22 }, { header: "Participante", key: "name", width: 36 }, { header: "Paquete", key: "package", width: 20 },
      { header: "Taller", key: "workshop", width: 28 }, { header: "Visita", key: "visit", width: 28 }, { header: "Fecha y hora", key: "scannedAt", width: 22, format: "datetime" },
      { header: "Registro", key: "source", width: 16 }, { header: "Registrado por", key: "admin", width: 30 },
    ], rows: result.items.map((record) => ({ folio: record.registration.folio, name: [record.registration.firstName, record.registration.lastName, record.registration.secondLastName].filter(Boolean).join(" "), package: record.registration.packageNameSnapshot, workshop: record.registration.workshop?.name, visit: record.registration.visit?.name, scannedAt: record.scannedAt, source: record.source === "MANUAL" ? "Manual" : "Código QR", admin: record.scannedByAdmin?.fullName ?? record.scannedByAdmin?.username })),
  });
  res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
  res.setHeader("Content-Disposition", `attachment; filename="asistencia-${id}.xlsx"`);
  return res.send(buffer);
});
