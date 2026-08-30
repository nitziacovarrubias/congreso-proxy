import { Router } from "express";
import { requireAdmin } from "../middleware/auth.js";
import { requireCsrf } from "../middleware/csrf.js";
import {
    cancelOrDeleteRegistration,
    listRegistrations,
    markRegistrationPaid,
    packageRegistrationSummary,
    registrationDetail,
    updateRegistration,
} from "../services/adminRegistration.service.js";
import { createRegistration } from "../services/registration.service.js";
import { createStyledWorkbook } from "../services/excel.service.js";
import { sendSuccess } from "../utils/api.js";
import { requiredParam } from "../utils/errors.js";
import { adminRegistrationSchema, markPaidSchema, paginationSchema, registrationPatchSchema } from "../validators/schemas.js";

export const adminRegistrationsRouter = Router();
adminRegistrationsRouter.use(requireAdmin);

adminRegistrationsRouter.get("/export", async (req, res) => {
    const pageSize = 100;
    const q = typeof req.query.q === "string" ? req.query.q : undefined;
    const firstPage = await listRegistrations({ page: 1, pageSize, q });
    const items = [...firstPage.items];
    for (let page = 2; page <= firstPage.pagination.totalPages; page += 1) {
        const nextPage = await listRegistrations({ page, pageSize, q });
        items.push(...nextPage.items);
    }
    const buffer = await createStyledWorkbook({
        title: "Registros del Congreso PROXY",
        subtitle: `Generado el ${new Date().toLocaleString("es-MX", { timeZone: "America/Hermosillo" })} · ${items.length} registros`,
        worksheetName: "Registros",
        columns: [
            { header: "Folio", key: "folio", width: 22 },
            { header: "Participante", key: "name", width: 34 },
            { header: "Correo", key: "email", width: 30 },
            { header: "Teléfono", key: "phone", width: 20 },
            { header: "Paquete", key: "package", width: 18 },
            { header: "Estilo de carnet", key: "badgeStyle", width: 18 },
            { header: "Precio del paquete", key: "packagePrice", width: 20, format: "currency" },
            { header: "Pago", key: "paymentStatus", width: 16 },
            { header: "Cantidad pagada", key: "paidAmount", width: 19, format: "currency" },
            { header: "Institución", key: "institution", width: 36 },
            { header: "Número de control", key: "controlNumber", width: 20 },
            { header: "Asistencias", key: "attendance", width: 14, format: "integer" },
            { header: "Fecha de registro", key: "createdAt", width: 22, format: "datetime" },
        ],
        rows: items.map((item) => {
            const payment = item.payments[0];
            return {
                folio: item.folio,
                name: [item.firstName, item.lastName, item.secondLastName].filter(Boolean).join(" "),
                email: item.email,
                phone: item.phone,
                package: item.packageNameSnapshot,
                badgeStyle: item.badge?.style ?? "Sin carnet",
                packagePrice: Number(item.packagePriceSnapshot),
                paymentStatus: payment ? "PAGADO" : "NO PAGADO",
                paidAmount: payment ? Number(payment.amount) : null,
                institution: item.isITHStudent ? "Instituto Tecnológico de Hermosillo" : item.institutionName,
                controlNumber: item.controlNumber,
                attendance: item._count.attendanceRecords,
                createdAt: item.createdAt,
            };
        }),
    });
    res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
    res.setHeader("Content-Disposition", 'attachment; filename="registros-proxy.xlsx"');
    return res.send(buffer);
});

adminRegistrationsRouter.get("/package-summary", async (_req, res) => {
    return sendSuccess(res, await packageRegistrationSummary());
});

adminRegistrationsRouter.get("/", async (req, res) => {
    const pagination = paginationSchema.parse(req.query);
    const data = await listRegistrations({
        ...pagination,
        q: typeof req.query.q === "string" ? req.query.q : undefined,
        packageId: typeof req.query.packageId === "string" ? req.query.packageId : undefined,
        paid: req.query.paid === "true" ? true : req.query.paid === "false" ? false : undefined,
        institution: typeof req.query.institution === "string" ? req.query.institution : undefined,
        sort: typeof req.query.sort === "string" ? req.query.sort : undefined,
        direction: req.query.direction === "asc" ? "asc" : "desc",
    });
    return sendSuccess(res, data);
});

adminRegistrationsRouter.post("/", requireCsrf, async (req, res) => {
    const input = adminRegistrationSchema.parse(req.body);
    const result = await createRegistration({
        data: input,
        source: "ADMIN",
        adminId: req.admin!.id,
        ipAddress: req.ip,
        allowDuplicate: req.query.allowDuplicate === "true",
    });
    return sendSuccess(
        res,
        { registration: result.registration, duplicates: result.duplicates },
        "Participante registrado.",
        201,
    );
});

adminRegistrationsRouter.get("/:id", async (req, res) => {
    return sendSuccess(res, await registrationDetail(requiredParam(req.params.id)));
});

adminRegistrationsRouter.patch("/:id", requireCsrf, async (req, res) => {
    const data = registrationPatchSchema.parse(req.body);
    const updated = await updateRegistration({
        id: requiredParam(req.params.id),
        data,
        adminId: req.admin!.id,
        authorization: req.header("x-action-authorization"),
        ipAddress: req.ip,
    });
    return sendSuccess(res, updated, "Datos actualizados.");
});

adminRegistrationsRouter.post("/:id/mark-paid", requireCsrf, async (req, res) => {
    const data = markPaidSchema.parse(req.body);
    const result = await markRegistrationPaid({
        registrationId: requiredParam(req.params.id),
        amount: data.amount,
        badgeStyle: data.badgeStyle,
        adminId: req.admin!.id,
        authorization: req.header("x-action-authorization"),
        ipAddress: req.ip,
    });
    return sendSuccess(res, result, "Pago confirmado y carnet generado.");
});

adminRegistrationsRouter.post("/:id/cancel", requireCsrf, async (req, res) => {
    const updated = await cancelOrDeleteRegistration({
        id: requiredParam(req.params.id),
        adminId: req.admin!.id,
        authorization: req.header("x-action-authorization"),
        action: "CANCEL_REGISTRATION",
        ipAddress: req.ip,
    });
    return sendSuccess(res, updated, "Registro cancelado.");
});

adminRegistrationsRouter.delete("/:id", requireCsrf, async (req, res) => {
    const updated = await cancelOrDeleteRegistration({
        id: requiredParam(req.params.id),
        adminId: req.admin!.id,
        authorization: req.header("x-action-authorization"),
        action: "DELETE_REGISTRATION",
        ipAddress: req.ip,
    });
    return sendSuccess(res, updated, "Registro eliminado de forma lógica.");
});