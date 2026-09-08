import { Router } from "express";
import { prisma } from "../db/prisma.js";
import { requireAdmin, requirePermission } from "../middleware/auth.js";
import { requireCsrf } from "../middleware/csrf.js";
import { consumeProtectedAction } from "../services/actionAuthorization.service.js";
import { writeAudit } from "../services/audit.service.js";
import { renderBadgePdf, renderBadgePng, renderBatchBadgePdf } from "../services/badge.service.js";
import { sendSuccess } from "../utils/api.js";
import { AppError, requiredParam } from "../utils/errors.js";
import { randomToken } from "../utils/crypto.js";
import { batchBadgeSchema, packageSettingsSchema, regenerateBadgeSchema } from "../validators/schemas.js";

export const adminBadgesRouter = Router();
adminBadgesRouter.use(requireAdmin);

adminBadgesRouter.get("/:registrationId/preview", requirePermission("BADGES_MANAGE"), async (req, res) => {
    const registrationId = requiredParam(req.params.registrationId, "registrationId");
    const buffer = await renderBadgePng(registrationId);
    res.setHeader("Content-Type", "image/png");
    res.setHeader("Cache-Control", "private, no-store");
    return res.send(buffer);
});

adminBadgesRouter.get("/:registrationId/png", requirePermission("BADGES_MANAGE"), async (req, res) => {
    const registrationId = requiredParam(req.params.registrationId, "registrationId");
    const registration = await prisma.registration.findUnique({ where: { id: registrationId }, select: { folio: true } });
    if (!registration) throw new AppError(404, "REGISTRATION_NOT_FOUND", "No se encontró el participante.");
    const buffer = await renderBadgePng(registrationId);
    res.setHeader("Content-Type", "image/png");
    res.setHeader("Content-Disposition", `attachment; filename="carnet-${registration.folio}.png"`);
    return res.send(buffer);
});

adminBadgesRouter.get("/:registrationId/pdf", requirePermission("BADGES_MANAGE"), async (req, res) => {
    const registrationId = requiredParam(req.params.registrationId, "registrationId");
    const registration = await prisma.registration.findUnique({ where: { id: registrationId }, select: { folio: true } });
    if (!registration) throw new AppError(404, "REGISTRATION_NOT_FOUND", "No se encontró el participante.");
    const buffer = await renderBadgePdf(registrationId);
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="carnet-${registration.folio}.pdf"`);
    return res.send(buffer);
});

adminBadgesRouter.post("/batch-pdf", requirePermission("BADGES_MANAGE"), requireCsrf, async (req, res) => {
    const filters = batchBadgeSchema.parse(req.body);
    const buffer = await renderBatchBadgePdf(filters);
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", 'attachment; filename="carnets-proxy-carta.pdf"');
    return res.send(buffer);
});

adminBadgesRouter.post("/:registrationId/regenerate", requirePermission("BADGES_MANAGE"), requireCsrf, async (req, res) => {
    const registrationId = requiredParam(req.params.registrationId, "registrationId");
    const data = regenerateBadgeSchema.parse(req.body);
    await consumeProtectedAction({
        token: req.header("x-action-authorization"),
        adminId: req.admin!.id,
        action: "REGENERATE_BADGE",
        resourceId: registrationId,
    });
    const result = await prisma.$transaction(async (tx) => {
        const registration = await tx.registration.findFirst({ where: { id: registrationId, financialStatus: "PAID", deletedAt: null } });
        if (!registration) throw new AppError(409, "REGISTRATION_NOT_CONFIRMED", "El participante no está confirmado.");
        const current = await tx.badge.findUnique({ where: { registrationId } });
        const style = data.badgeStyle ?? current?.style ?? "BLUE";
        const badge = current
            ? await tx.badge.update({ where: { id: current.id }, data: { qrToken: randomToken(), style, status: "ACTIVE", generatedAt: new Date() } })
            : await tx.badge.create({ data: { registrationId, qrToken: randomToken(), style } });
        await tx.registration.update({ where: { id: registrationId }, data: { badgeStyle: style } });
        await writeAudit(tx, {
            adminId: req.admin!.id,
            action: "BADGE_REGENERATED",
            entityType: "Registration",
            entityId: registrationId,
            metadata: { badgeId: badge.id, badgeStyle: badge.style },
            ipAddress: req.ip,
        });
        return { id: badge.id, status: badge.status, style: badge.style, generatedAt: badge.generatedAt };
    });
    return sendSuccess(res, result, "Carnet regenerado. El QR anterior dejó de ser válido.");
});

adminBadgesRouter.post("/:registrationId/revoke", requirePermission("BADGES_MANAGE"), requireCsrf, async (req, res) => {
    const registrationId = requiredParam(req.params.registrationId, "registrationId");
    await consumeProtectedAction({
        token: req.header("x-action-authorization"),
        adminId: req.admin!.id,
        action: "REVOKE_BADGE",
        resourceId: registrationId,
    });
    const result = await prisma.$transaction(async (tx) => {
        const badge = await tx.badge.update({ where: { registrationId }, data: { status: "REVOKED" } });
        await writeAudit(tx, {
            adminId: req.admin!.id,
            action: "BADGE_REVOKED",
            entityType: "Registration",
            entityId: registrationId,
            metadata: { badgeId: badge.id },
            ipAddress: req.ip,
        });
        return { id: badge.id, status: badge.status };
    });
    return sendSuccess(res, result, "Carnet revocado.");
});

adminBadgesRouter.patch("/packages/:packageId", requirePermission("SETTINGS_MANAGE"), requireCsrf, async (req, res) => {
    const packageId = requiredParam(req.params.packageId, "packageId");
    const input = packageSettingsSchema.parse(req.body);
    const pkg = await prisma.package.update({
        where: { id: packageId },
        data: { price: input.price },
        select: { id: true, name: true, slug: true, price: true, currency: true, color: true, displayOrder: true },
    });
    await writeAudit(prisma, {
        adminId: req.admin!.id,
        action: "PACKAGE_PRICE_UPDATED",
        entityType: "Package",
        entityId: pkg.id,
        metadata: { price: String(pkg.price), currency: pkg.currency },
        ipAddress: req.ip,
    });
    return sendSuccess(res, { ...pkg, price: Number(pkg.price) }, "Precio actualizado.");
});
