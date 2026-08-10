import { Router } from "express";
import type { PaymentStatus, RegistrationStatus } from "@prisma/client";
import { requireAdmin } from "../middleware/auth.js";
import { requireCsrf } from "../middleware/csrf.js";
import {
    cancelOrDeleteRegistration,
    confirmRegistration,
    listRegistrations,
    recordPayment,
    registrationDetail,
    updateRegistration,
} from "../services/adminRegistration.service.js";
import { createRegistration } from "../services/registration.service.js";
import { deliverWhatsApp } from "../services/whatsapp.service.js";
import { prisma } from "../db/prisma.js";
import { csvCell } from "../utils/text.js";
import { sendSuccess } from "../utils/api.js";
import { requiredParam } from "../utils/errors.js";
import { adminRegistrationSchema, paginationSchema, paymentSchema, registrationPatchSchema } from "../validators/schemas.js";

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
    const header = ["Folio", "Nombre", "Correo", "Teléfono", "Paquete", "Estado", "Institución", "Creado"];
    const rows = items.map((item) => [
        item.folio,
        [item.firstName, item.lastName, item.secondLastName].filter(Boolean).join(" "),
        item.email,
        item.phone,
        item.packageNameSnapshot,
        item.status,
        item.institutionName,
        item.createdAt.toISOString(),
    ]);
    const csv = `\uFEFF${[header, ...rows].map((row) => row.map(csvCell).join(",")).join("\n")}`;
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Content-Disposition", 'attachment; filename="registros-proxy.csv"');
    return res.send(csv);
});

adminRegistrationsRouter.get("/", async (req, res) => {
    const pagination = paginationSchema.parse(req.query);
    const data = await listRegistrations({
        ...pagination,
        q: typeof req.query.q === "string" ? req.query.q : undefined,
        status: typeof req.query.status === "string" ? (req.query.status as RegistrationStatus) : undefined,
        packageId: typeof req.query.packageId === "string" ? req.query.packageId : undefined,
        paymentStatus: typeof req.query.paymentStatus === "string" ? (req.query.paymentStatus as PaymentStatus) : undefined,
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
    let payment = null;
    let confirmation = null;
    if (input.payment) {
        payment = await recordPayment({
            registrationId: result.registration.id,
            data: input.payment,
            adminId: req.admin!.id,
            ipAddress: req.ip,
        });
        if (input.payment.status === "CONFIRMED") {
            confirmation = await confirmRegistration({ id: result.registration.id, adminId: req.admin!.id, ipAddress: req.ip });
        }
    }
    return sendSuccess(
        res,
        { registration: result.registration, duplicates: result.duplicates, payment, confirmation },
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

adminRegistrationsRouter.post("/:id/confirm", requireCsrf, async (req, res) => {
    return sendSuccess(
        res,
        await confirmRegistration({ id: requiredParam(req.params.id), adminId: req.admin!.id, ipAddress: req.ip }),
        "Participante confirmado y carnet activo.",
    );
});

adminRegistrationsRouter.post("/:id/payment", requireCsrf, async (req, res) => {
    const data = paymentSchema.parse(req.body);
    const payment = await recordPayment({
        registrationId: requiredParam(req.params.id),
        data,
        adminId: req.admin!.id,
        authorization: req.header("x-action-authorization"),
        ipAddress: req.ip,
    });
    return sendSuccess(res, payment, "Pago registrado.", 201);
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

adminRegistrationsRouter.post("/:id/whatsapp/retry", requireCsrf, async (req, res) => {
    const id = requiredParam(req.params.id);
    const registration = await prisma.registration.findFirst({
        where: { id, deletedAt: null },
        include: { event: true, package: true },
    });
    if (!registration) return res.status(404).json({ success: false, message: "Registro no encontrado", requestId: req.requestId });
    return sendSuccess(res, await deliverWhatsApp(registration), "Reintento procesado.");
});