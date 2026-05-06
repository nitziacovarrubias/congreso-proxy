import { Router } from "express";
import { prisma } from "../db/prisma.js";
import { requireAuth, requireRole } from "../middleware/auth.js";

const router = Router();

// POST /scan/lookup { qrToken, sessionId }
router.post("/lookup", requireAuth(), requireRole("ADMIN", "STAFF"), async (req, res) => {
    const { qrToken, sessionId } = req.body || {};
    if (!qrToken || !sessionId) {
        return res.status(400).json({ message: "qrToken and sessionId are required" });
    }

    const session = await prisma.session.findUnique({
        where: { id: Number(sessionId) },
        select: { id: true, name: true, isActive: true, type: true, requiresAttendance: true },
    });

    if (!session || !session.isActive) {
        return res.status(404).json({ allowed: false, reason: "SESSION_NOT_FOUND" });
    }

    const ticket = await prisma.ticket.findUnique({
        where: { qrToken: String(qrToken) },
        include: { participant: true },
    });

    if (!ticket) return res.status(404).json({ allowed: false, reason: "INVALID_QR" });
    if (!ticket.isActive) return res.status(403).json({ allowed: false, reason: "TICKET_INACTIVE" });

    // Megabyte: no registra asistencias
    if (ticket.package === "MEGABYTE") {
        const alreadyRegistered = await prisma.attendance.findUnique({
            where: { ticketId_sessionId: { ticketId: ticket.id, sessionId: session.id } },
        });

        return res.json({
            allowed: false,
            reason: "MEGABYTE_NO_ATTENDANCE",
            alreadyRegistered: !!alreadyRegistered,
            session,
            ticket: { id: ticket.id, folio: ticket.folio, package: ticket.package },
            participant: ticket.participant,
        });
    }

    // Validar acceso por SessionAccess
    const access = await prisma.sessionAccess.findUnique({
        where: { sessionId_package: { sessionId: session.id, package: ticket.package } },
    });

    const alreadyRegistered = await prisma.attendance.findUnique({
        where: { ticketId_sessionId: { ticketId: ticket.id, sessionId: session.id } },
    });

    if (!access) {
        return res.json({
            allowed: false,
            reason: "NO_ACCESS_TO_SESSION",
            alreadyRegistered: !!alreadyRegistered,
            session,
            ticket: { id: ticket.id, folio: ticket.folio, package: ticket.package },
            participant: ticket.participant,
        });
    }

    return res.json({
        allowed: true,
        reason: "OK",
        alreadyRegistered: !!alreadyRegistered,
        session,
        ticket: { id: ticket.id, folio: ticket.folio, package: ticket.package },
        participant: ticket.participant,
    });
});

export default router;
