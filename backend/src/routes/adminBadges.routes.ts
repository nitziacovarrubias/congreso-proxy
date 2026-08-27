import path from "node:path";
import { Router } from "express";
import multer from "multer";
import sharp from "sharp";
import { prisma } from "../db/prisma.js";
import { requireAdmin } from "../middleware/auth.js";
import { requireCsrf } from "../middleware/csrf.js";
import { consumeProtectedAction } from "../services/actionAuthorization.service.js";
import { writeAudit } from "../services/audit.service.js";
import { renderBadgePdf, renderBadgePng, renderBatchBadgePdf } from "../services/badge.service.js";
import { readAsset, saveBadgeBackground } from "../services/storage.service.js";
import { sendSuccess } from "../utils/api.js";
import { AppError, requiredParam } from "../utils/errors.js";
import { randomToken } from "../utils/crypto.js";
import { batchBadgeSchema, packageSettingsSchema } from "../validators/schemas.js";

export const adminBadgesRouter = Router();
adminBadgesRouter.use(requireAdmin);

const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 5 * 1024 * 1024, files: 1 },
    fileFilter: (_req, file, callback) => {
        const allowed = new Set(["image/png", "image/jpeg", "image/webp"]);
        if (allowed.has(file.mimetype)) callback(null, true);
        else callback(new AppError(400, "INVALID_IMAGE_TYPE", "Usa una imagen PNG, JPG o WebP."));
    },
});

adminBadgesRouter.get("/:registrationId/preview", async (req, res) => {
    const registrationId = requiredParam(req.params.registrationId, "registrationId");
    const buffer = await renderBadgePng(registrationId);
    res.setHeader("Content-Type", "image/png");
    res.setHeader("Cache-Control", "private, no-store");
    return res.send(buffer);
});

adminBadgesRouter.get("/:registrationId/png", async (req, res) => {
    const registrationId = requiredParam(req.params.registrationId, "registrationId");
    const registration = await prisma.registration.findUnique({ where: { id: registrationId }, select: { folio: true } });
    if (!registration) throw new AppError(404, "REGISTRATION_NOT_FOUND", "No se encontró el participante.");
    const buffer = await renderBadgePng(registrationId);
    res.setHeader("Content-Type", "image/png");
    res.setHeader("Content-Disposition", `attachment; filename="carnet-${registration.folio}.png"`);
    return res.send(buffer);
});

adminBadgesRouter.get("/:registrationId/pdf", async (req, res) => {
    const registrationId = requiredParam(req.params.registrationId, "registrationId");
    const registration = await prisma.registration.findUnique({ where: { id: registrationId }, select: { folio: true } });
    if (!registration) throw new AppError(404, "REGISTRATION_NOT_FOUND", "No se encontró el participante.");
    const buffer = await renderBadgePdf(registrationId);
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="carnet-${registration.folio}.pdf"`);
    return res.send(buffer);
});

adminBadgesRouter.post("/batch-pdf", requireCsrf, async (req, res) => {
    const filters = batchBadgeSchema.parse(req.body);
    const buffer = await renderBatchBadgePdf(filters);
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", 'attachment; filename="carnets-proxy-carta.pdf"');
    return res.send(buffer);
});

adminBadgesRouter.post("/:registrationId/regenerate", requireCsrf, async (req, res) => {
    const registrationId = requiredParam(req.params.registrationId, "registrationId");
    await consumeProtectedAction({
        token: req.header("x-action-authorization"),
        adminId: req.admin!.id,
        action: "REGENERATE_BADGE",
        resourceId: registrationId,
    });
    const result = await prisma.$transaction(async (tx) => {
        const registration = await tx.registration.findFirst({ where: { id: registrationId, status: "CONFIRMED", deletedAt: null } });
        if (!registration) throw new AppError(409, "REGISTRATION_NOT_CONFIRMED", "El participante no está confirmado.");
        const current = await tx.badge.findUnique({ where: { registrationId } });
        const badge = current
            ? await tx.badge.update({ where: { id: current.id }, data: { qrToken: randomToken(), status: "ACTIVE", generatedAt: new Date() } })
            : await tx.badge.create({ data: { registrationId, qrToken: randomToken() } });
        await writeAudit(tx, {
            adminId: req.admin!.id,
            action: "BADGE_REGENERATED",
            entityType: "Registration",
            entityId: registrationId,
            metadata: { badgeId: badge.id },
            ipAddress: req.ip,
        });
        return { id: badge.id, status: badge.status, generatedAt: badge.generatedAt };
    });
    return sendSuccess(res, result, "Carnet regenerado. El QR anterior dejó de ser válido.");
});

adminBadgesRouter.post("/:registrationId/revoke", requireCsrf, async (req, res) => {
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

adminBadgesRouter.patch("/packages/:packageId", requireCsrf, async (req, res) => {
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

adminBadgesRouter.get("/templates/:packageId/background", async (req, res) => {
    const packageId = requiredParam(req.params.packageId, "packageId");
    const pkg = await prisma.package.findUnique({
        where: { id: packageId },
        select: { badgeBackgroundPath: true },
    });
    if (!pkg) throw new AppError(404, "PACKAGE_NOT_FOUND", "No se encontró el paquete.");
    const buffer = await readAsset(pkg.badgeBackgroundPath);
    res.type(path.extname(pkg.badgeBackgroundPath));
    res.setHeader("Cache-Control", "private, no-cache");
    return res.send(buffer);
});

adminBadgesRouter.patch("/templates/:packageId", requireCsrf, upload.single("background"), async (req, res) => {
    const packageId = requiredParam(req.params.packageId, "packageId");
    if (!req.file) throw new AppError(400, "IMAGE_REQUIRED", "Selecciona una imagen de fondo.");
    const metadata = await sharp(req.file.buffer).metadata();
    if (!metadata.width || !metadata.height) throw new AppError(400, "INVALID_IMAGE", "No se pudieron leer las dimensiones.");
    if (metadata.width < 600 || metadata.height < 900) {
        throw new AppError(400, "IMAGE_TOO_SMALL", "El fondo debe medir al menos 600 × 900 px.");
    }
    const ratio = metadata.width / metadata.height;
    if (ratio < 0.58 || ratio > 0.76) {
        throw new AppError(400, "INVALID_ASPECT_RATIO", "Usa una imagen vertical cercana a la proporción 2:3.");
    }
    const extensionByMime: Record<string, string> = {
        "image/png": "png",
        "image/jpeg": "jpg",
        "image/webp": "webp",
    };
    const extension = extensionByMime[req.file.mimetype] ?? path.extname(req.file.originalname).slice(1);
    const storedPath = await saveBadgeBackground(packageId, extension, req.file.buffer);
    const pkg = await prisma.package.update({
        where: { id: packageId },
        data: { badgeBackgroundPath: storedPath },
        select: { id: true, name: true, badgeBackgroundPath: true },
    });
    await writeAudit(prisma, {
        adminId: req.admin!.id,
        action: "BADGE_BACKGROUND_UPDATED",
        entityType: "Package",
        entityId: pkg.id,
        metadata: { mimeType: req.file.mimetype, width: metadata.width, height: metadata.height },
        ipAddress: req.ip,
    });
    return sendSuccess(res, pkg, "Fondo actualizado.");
});
