import { Router } from "express";
import { prisma } from "../db/prisma.js";
import { requireAuth, requireRole } from "../middleware/auth.js";

const router = Router();

// POST /checkin/scan { qrToken }
router.post("/scan", requireAuth(), requireRole("ADMIN", "STAFF"), async (req, res) => {
    const { qrToken } = req.body || {};
    if (!qrToken) return res.status(400).json({ message: "qrToken is required" });

    const ticket = await prisma.ticket.findUnique({
        where: { qrToken: String(qrToken) },
        include: { participant: true },
    });

    if (!ticket) return res.status(404).json({ status: "INVALID_QR" });
    if (!ticket.isActive) return res.status(403).json({ status: "TICKET_INACTIVE" });

    try {
        const checkIn = await prisma.checkIn.create({
            data: { ticketId: ticket.id, staffId: req.user.id },
        });

        return res.status(201).json({
            status: "CHECKED_IN",
            checkIn: { id: checkIn.id, scannedAt: checkIn.scannedAt },
            ticket: { id: ticket.id, folio: ticket.folio, package: ticket.package },
            participant: ticket.participant,
        });
    } catch {
        // ticketId es unique → ya había check-in
        const existing = await prisma.checkIn.findUnique({ where: { ticketId: ticket.id } });
        return res.status(200).json({
            status: "ALREADY_CHECKED_IN",
            checkIn: existing ? { id: existing.id, scannedAt: existing.scannedAt } : null,
            ticket: { id: ticket.id, folio: ticket.folio, package: ticket.package },
            participant: ticket.participant,
        });
    }
});

export default router;
