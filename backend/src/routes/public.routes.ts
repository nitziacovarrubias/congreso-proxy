import { Router } from "express";
import { publicRegistrationSchema } from "../validators/schemas.js";
import { createRegistration, getActiveEvent } from "../services/registration.service.js";
import { registrationRateLimit } from "../middleware/rateLimits.js";
import { sendSuccess } from "../utils/api.js";
import { AppError, requiredParam } from "../utils/errors.js";
import { phoneLastFour } from "../utils/phone.js";
import { randomToken, sha256 } from "../utils/crypto.js";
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
    const suppliedToken = req.header("x-registration-token")?.trim();
    if (suppliedToken && !/^[A-Za-z0-9_-]{32,200}$/.test(suppliedToken)) {
        throw new AppError(400, "INVALID_REGISTRATION_TOKEN", "El identificador local del registro no es válido.");
    }
    const registrationToken = suppliedToken || randomToken();
    const result = await createRegistration({
        data,
        source: "PUBLIC_FORM",
        submissionKey: idempotencyKey,
        browserTokenHash: sha256(registrationToken),
        ipAddress: req.ip,
    });

    return sendSuccess(
        res,
        {
            folio: result.registration.folio,
            status: result.registration.status,
            package: result.registration.packageNameSnapshot,
            createdAt: result.registration.createdAt,
            idempotent: result.idempotent,
            registrationToken,
        },
        result.idempotent ? "Esta solicitud ya había sido recibida." : "Recibimos tu solicitud de registro.",
        result.idempotent ? 200 : 201,
    );
});

publicRouter.get("/registrations/current", registrationRateLimit, async (req, res) => {
    const registrationToken = req.header("x-registration-token")?.trim();
    if (!registrationToken || !/^[A-Za-z0-9_-]{32,200}$/.test(registrationToken)) {
        throw new AppError(401, "REGISTRATION_TOKEN_REQUIRED", "No se encontró un registro guardado en este navegador.");
    }

    const registration = await prisma.registration.findFirst({
        where: {
            browserTokenHash: sha256(registrationToken),
            deletedAt: null,
            event: { is: { isActive: true } },
        },
        select: {
            folio: true,
            status: true,
            packageNameSnapshot: true,
            createdAt: true,
        },
    });
    if (!registration) {
        throw new AppError(404, "REGISTRATION_TOKEN_NOT_FOUND", "No se encontró un registro vigente en este navegador.");
    }

    res.setHeader("Cache-Control", "no-store");
    res.vary("X-Registration-Token");
    return sendSuccess(res, {
        folio: registration.folio,
        status: registration.status,
        package: registration.packageNameSnapshot,
        createdAt: registration.createdAt,
    });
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