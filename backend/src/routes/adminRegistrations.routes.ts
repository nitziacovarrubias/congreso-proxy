import { Router } from "express";
import { requireAdmin, requirePermission } from "../middleware/auth.js";
import { requireCsrf } from "../middleware/csrf.js";
import { cancelOrDeleteRegistration, cancelReservation, listRegistrations, packageRegistrationSummary, recordPayment, registrationDetail, updateRegistration, voidPayment } from "../services/adminRegistration.service.js";
import { createRegistration } from "../services/registration.service.js";
import { createStyledWorkbook } from "../services/excel.service.js";
import { sendSuccess } from "../utils/api.js";
import { requiredParam } from "../utils/errors.js";
import { adminRegistrationSchema, cancelReservationSchema, paginationSchema, paymentSchema, registrationPatchSchema, voidPaymentSchema } from "../validators/schemas.js";

export const adminRegistrationsRouter = Router();
adminRegistrationsRouter.use(requireAdmin, requirePermission("REGISTRATIONS_READ"));

adminRegistrationsRouter.get("/export", async (req, res) => {
  const q = typeof req.query.q === "string" ? req.query.q : undefined;
  const firstPage = await listRegistrations({ page: 1, pageSize: 100, q });
  const items = [...firstPage.items];
  for (let page = 2; page <= firstPage.pagination.totalPages; page += 1) items.push(...(await listRegistrations({ page, pageSize: 100, q })).items);
  const labels = { UNPAID: "NO PAGADO", PARTIAL: "APARTADO", PAID: "PAGADO" } as const;
  const buffer = await createStyledWorkbook({
    title: "Registros del Congreso PROXY",
    subtitle: `Generado el ${new Date().toLocaleString("es-MX", { timeZone: "America/Hermosillo" })} · ${items.length} registros`,
    worksheetName: "Registros",
    columns: [
      { header: "Folio", key: "folio", width: 22 }, { header: "Participante", key: "name", width: 36 },
      { header: "Correo", key: "email", width: 30 }, { header: "Teléfono", key: "phone", width: 20 },
      { header: "NSS", key: "nss", width: 18 }, { header: "Talla de camiseta", key: "shirtSize", width: 20 },
      { header: "Paquete", key: "package", width: 18 }, { header: "Estado", key: "financialStatus", width: 16 },
      { header: "Precio", key: "price", width: 16, format: "currency" }, { header: "Recibido", key: "amountPaid", width: 16, format: "currency" },
      { header: "Saldo", key: "balance", width: 16, format: "currency" }, { header: "Responsable", key: "owner", width: 32 },
      { header: "Taller", key: "workshop", width: 30 }, { header: "Visita", key: "visit", width: 28 },
      { header: "Carnet", key: "badgeStyle", width: 16 }, { header: "Asistencias", key: "attendance", width: 14, format: "integer" },
      { header: "Fecha de registro", key: "createdAt", width: 22, format: "datetime" },
    ],
    rows: items.map((item) => ({
      folio: item.folio, name: [item.firstName, item.lastName, item.secondLastName].filter(Boolean).join(" "), email: item.email, phone: item.phone,
      nss: item.nss, shirtSize: item.shirtSize,
      package: item.packageNameSnapshot, financialStatus: labels[item.financialStatus], price: Number(item.packagePriceSnapshot), amountPaid: Number(item.amountPaid),
      balance: Math.max(Number(item.packagePriceSnapshot) - Number(item.amountPaid), 0), owner: item.paymentOwner?.fullName, workshop: item.workshop?.name,
      visit: item.visit?.name, badgeStyle: item.badgeStyle, attendance: item._count.attendanceRecords, createdAt: item.createdAt,
    })),
  });
  res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
  res.setHeader("Content-Disposition", 'attachment; filename="registros-proxy.xlsx"');
  return res.send(buffer);
});

adminRegistrationsRouter.get("/package-summary", async (_req, res) => sendSuccess(res, await packageRegistrationSummary()));
adminRegistrationsRouter.get("/", async (req, res) => {
  const pagination = paginationSchema.parse(req.query);
  const financial = typeof req.query.financialStatus === "string" && ["UNPAID", "PARTIAL", "PAID"].includes(req.query.financialStatus) ? req.query.financialStatus as "UNPAID" | "PARTIAL" | "PAID" : undefined;
  return sendSuccess(res, await listRegistrations({
    ...pagination, q: typeof req.query.q === "string" ? req.query.q : undefined, packageId: typeof req.query.packageId === "string" ? req.query.packageId : undefined,
    financialStatus: financial, institution: typeof req.query.institution === "string" ? req.query.institution : undefined,
    sort: typeof req.query.sort === "string" ? req.query.sort : undefined, direction: req.query.direction === "asc" ? "asc" : "desc",
  }));
});

adminRegistrationsRouter.post("/", requirePermission("REGISTRATIONS_WRITE"), requireCsrf, async (req, res) => {
  const input = adminRegistrationSchema.parse(req.body);
  const result = await createRegistration({ data: input, source: "ADMIN", adminId: req.admin!.id, ipAddress: req.ip, allowDuplicate: req.query.allowDuplicate === "true" });
  return sendSuccess(res, { registration: result.registration, duplicates: result.duplicates }, "Participante registrado.", 201);
});
adminRegistrationsRouter.get("/:id", async (req, res) => sendSuccess(res, await registrationDetail(requiredParam(req.params.id))));
adminRegistrationsRouter.patch("/:id", requirePermission("REGISTRATIONS_WRITE"), requireCsrf, async (req, res) => {
  const data = registrationPatchSchema.extend({ workshopId: registrationPatchSchema.shape.packageId.optional().nullable(), visitId: registrationPatchSchema.shape.packageId.optional().nullable(), badgeStyle: paymentSchema.shape.badgeStyle.optional() }).parse(req.body);
  return sendSuccess(res, await updateRegistration({ id: requiredParam(req.params.id), data, adminId: req.admin!.id, authorization: req.header("x-action-authorization"), ipAddress: req.ip }), "Datos actualizados.");
});
adminRegistrationsRouter.post("/:id/payments", requirePermission("PAYMENTS_WRITE"), requireCsrf, async (req, res) => {
  const data = paymentSchema.parse(req.body);
  const result = await recordPayment({ registrationId: requiredParam(req.params.id), ...data, adminId: req.admin!.id, authorization: req.header("x-action-authorization"), ipAddress: req.ip });
  return sendSuccess(res, result, data.targetStatus === "PAID" ? "Pago completado y carnet generado." : "Abono registrado.", 201);
});
adminRegistrationsRouter.post("/:id/payments/:paymentId/void", requirePermission("PAYMENTS_WRITE"), requireCsrf, async (req, res) => {
  const data = voidPaymentSchema.parse(req.body);
  return sendSuccess(res, await voidPayment({ paymentId: requiredParam(req.params.paymentId), reason: data.reason, adminId: req.admin!.id, authorization: req.header("x-action-authorization"), ipAddress: req.ip }), "Movimiento cancelado.");
});
adminRegistrationsRouter.post("/:id/cancel-reservation", requirePermission("PAYMENTS_WRITE"), requireCsrf, async (req, res) => {
  const data = cancelReservationSchema.parse(req.body);
  return sendSuccess(res, await cancelReservation({ registrationId: requiredParam(req.params.id), reason: data.reason, adminId: req.admin!.id, authorization: req.header("x-action-authorization"), ipAddress: req.ip }), "Apartado cancelado.");
});
adminRegistrationsRouter.post("/:id/cancel", requirePermission("REGISTRATIONS_WRITE"), requireCsrf, async (req, res) => sendSuccess(res, await cancelOrDeleteRegistration({ id: requiredParam(req.params.id), adminId: req.admin!.id, authorization: req.header("x-action-authorization"), action: "CANCEL_REGISTRATION", ipAddress: req.ip }), "Registro cancelado."));
adminRegistrationsRouter.delete("/:id", requirePermission("REGISTRATIONS_WRITE"), requireCsrf, async (req, res) => sendSuccess(res, await cancelOrDeleteRegistration({ id: requiredParam(req.params.id), adminId: req.admin!.id, authorization: req.header("x-action-authorization"), action: "DELETE_REGISTRATION", ipAddress: req.ip }), "Registro eliminado de forma lógica."));
