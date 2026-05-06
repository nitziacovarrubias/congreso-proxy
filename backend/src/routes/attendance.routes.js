import { Router } from "express";
import { prisma } from "../db/prisma.js";
import { requireAuth, requireRole } from "../middleware/auth.js";

const router = Router();

// POST /attendance/register { qrToken, sessionId }
router.post("/register", requireAuth(), requireRole("ADMIN", "STAFF"), async (req, res) => {
    const { qrToken, sessionId } = req.body || {};
    if (!qrToken || !sessionId) {
        return res.status(400).json({ message: "qrToken and sessionId are required" });
    }

    const session = await prisma.session.findUnique({
        where: { id: Number(sessionId) },
        select: { id: true, name: true, isActive: true },
    });
    if (!session || !session.isActive) {
        return res.status(404).json({ status: "DENIED", reason: "SESSION_NOT_FOUND" });
    }

    const ticket = await prisma.ticket.findUnique({
        where: { qrToken: String(qrToken) },
        include: { participant: true },
    });
    if (!ticket) return res.status(404).json({ status: "DENIED", reason: "INVALID_QR" });
    if (!ticket.isActive) return res.status(403).json({ status: "DENIED", reason: "TICKET_INACTIVE" });

    if (ticket.package === "MEGABYTE") {
        return res.status(403).json({ status: "DENIED", reason: "MEGABYTE_NO_ATTENDANCE" });
    }

    const access = await prisma.sessionAccess.findUnique({
        where: { sessionId_package: { sessionId: session.id, package: ticket.package } },
    });
    if (!access) {
        return res.status(403).json({ status: "DENIED", reason: "NO_ACCESS_TO_SESSION" });
    }

    try {
        const attendance = await prisma.attendance.create({
            data: { ticketId: ticket.id, sessionId: session.id, staffId: req.user.id },
        });

        return res.status(201).json({
            status: "REGISTERED",
            attendance: { id: attendance.id, scannedAt: attendance.scannedAt },
            session,
            ticket: { id: ticket.id, folio: ticket.folio, package: ticket.package },
            participant: ticket.participant,
        });
    } catch {
        return res.status(200).json({
            status: "ALREADY_REGISTERED",
            session,
            ticket: { id: ticket.id, folio: ticket.folio, package: ticket.package },
            participant: ticket.participant,
        });
    }
});

export default router;
