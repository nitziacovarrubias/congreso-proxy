import { Router } from "express";
import { publicRegistrationSchema } from "../validators/schemas.js";
import { createRegistration, getActiveEvent } from "../services/registration.service.js";
import { buildWhatsAppLink, deliverWhatsApp } from "../services/whatsapp.service.js";
import { registrationRateLimit } from "../middleware/rateLimits.js";
import { sendSuccess } from "../utils/api.js";
import { AppError, requiredParam } from "../utils/errors.js";
import { phoneLastFour } from "../utils/phone.js";
import { prisma } from "../db/prisma.js";

export const publicRouter = Router();

publicRouter.get("/event", async (_req, res) => {
    const event = await getActiveEvent();
    return sendSuccess(res, {
        id: event.id,
        name: event.name,
        edition: event.edition,
        description: event.description,
        startDate: event.startDate,
        endDate: event.endDate,
        location: event.location,
        timezone: event.timezone,
        registrationOpen: event.registrationOpen,
    });
});

publicRouter.get("/packages", async (_req, res) => {
    const event = await getActiveEvent();
    return sendSuccess(
        res,
        event.packages.map((item) => ({
            id: item.id,
            name: item.name,
            slug: item.slug,
            description: item.description,
            price: Number(item.price),
            currency: item.currency,
            color: item.color,
            displayOrder: item.displayOrder,
        })),
    );
});

publicRouter.post("/registrations", registrationRateLimit, async (req, res) => {
    const data = publicRegistrationSchema.parse(req.body);
    const idempotencyKey = req.header("idempotency-key")?.trim().slice(0, 100);
    const result = await createRegistration({
        data,
        source: "PUBLIC_FORM",
        submissionKey: idempotencyKey,
        ipAddress: req.ip,
    });

    const whatsapp = result.idempotent
        ? { mode: "LINK" as const, status: "LINK_READY" as const, link: buildWhatsAppLink(result.registration) }
        : await deliverWhatsApp(result.registration);

    return sendSuccess(
        res,
        {
            folio: result.registration.folio,
            status: result.registration.status,
            whatsapp,
            idempotent: result.idempotent,
        },
        result.idempotent ? "Esta solicitud ya había sido recibida." : "Recibimos tu solicitud de registro.",
        result.idempotent ? 200 : 201,
    );
});

publicRouter.get("/registrations/:folio/status", registrationRateLimit, async (req, res) => {
    const folio = requiredParam(req.params.folio, "folio");
    const email = typeof req.query.email === "string" ? req.query.email.trim().toLowerCase() : "";
    const last4 = typeof req.query.last4 === "string" ? req.query.last4.replace(/\D/g, "") : "";
    if (!email || last4.length !== 4) {
        throw new AppError(400, "STATUS_VALIDATION_REQUIRED", "Indica el correo y los últimos 4 dígitos del teléfono.");
    }
    const registration = await prisma.registration.findFirst({
        where: { folio: { equals: folio, mode: "insensitive" }, email, deletedAt: null },
        select: { folio: true, status: true, phone: true, packageNameSnapshot: true, createdAt: true, confirmedAt: true },
    });
    if (!registration || phoneLastFour(registration.phone) !== last4) {
        throw new AppError(404, "REGISTRATION_NOT_FOUND", "No se encontró una solicitud con esos datos.");
    }
    return sendSuccess(res, {
        folio: registration.folio,
        status: registration.status,
        package: registration.packageNameSnapshot,
        createdAt: registration.createdAt,
        confirmedAt: registration.confirmedAt,
    });
});