import { Router } from "express";
import { prisma } from "../db/prisma.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { v4 as uuidv4 } from "uuid";
import * as participantsController from "../controllers/participants.controller.js";

const router = Router();

function makeFolio() {
    const year = new Date().getFullYear();
    const rand = Math.random().toString(36).slice(2, 8).toUpperCase();
    return `PX-${year}-${rand}`;
}

// GET /participants
router.get(
    "/participants",
    requireAuth(),
    requireRole("ADMIN"),
    participantsController.list
);

// POST /participants 
router.post(
    "/participants",
    requireAuth(),
    requireRole("ADMIN"),
    async (req, res) => {
        const {
            fullName,
            email,
            phone,
            type,
            controlNumber,
            semester,
            career,
            package: packageTier,
        } = req.body || {};

        if (!fullName || !email) {
            return res.status(400).json({ message: "fullName and email are required" });
        }

        const finalType = type || "GENERAL";

        if (finalType === "ITH_STUDENT") {
            if (!controlNumber || !semester) {
                return res.status(400).json({
                    message: "controlNumber and semester are required for ITH_STUDENT",
                });
            }
        }

        const cleanEmail = String(email).trim().toLowerCase();

        try {
            const result = await prisma.$transaction(async (tx) => {
                const participant = await tx.participant.create({
                    data: {
                        fullName: String(fullName).trim(),
                        email: cleanEmail,
                        phone: phone ? String(phone).trim() : null,
                        type: finalType,
                        controlNumber:
                            finalType === "ITH_STUDENT"
                                ? String(controlNumber).trim()
                                : null,
                        semester:
                            finalType === "ITH_STUDENT" ? Number(semester) : null,
                        career:
                            finalType === "ITH_STUDENT"
                                ? career || "ING_SISTEMAS_COMPUTACIONALES"
                                : null,
                    },
                });

                const ticket = await tx.ticket.create({
                    data: {
                        participantId: participant.id,
                        folio: makeFolio(),
                        qrToken: uuidv4(),
                        isActive: true,
                        package: packageTier || "MEGABYTE",
                    },
                });

                return { participant, ticket };
            });

            res.status(201).json(result);
        } catch (err) {
            res.status(409).json({
                message:
                    "Could not create participant (maybe duplicated email/controlNumber)",
                detail: String(err?.message || err),
            });
        }
    }
);

export default router;
