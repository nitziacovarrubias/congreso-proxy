import { Router } from "express";
import { prisma } from "../db/prisma.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { generateBadgePdf } from "../services/badgePdf.service.js";
import { fileToDataUri } from "../services/assets.service.js";

const router = Router();

// GET /tickets/:id/badge.pdf (ADMIN) -> preview del gafete
router.get("/:id/badge.pdf", requireAuth(), requireRole("ADMIN"), async (req, res) => {
    const ticketId = Number(req.params.id);
    if (!ticketId) return res.status(400).json({ message: "Invalid ticket id" });

    const ticket = await prisma.ticket.findUnique({
        where: { id: ticketId },
        include: { participant: true },
    });

    if (!ticket) return res.status(404).json({ message: "Ticket not found" });

    const logoDataUri = await fileToDataUri("src/assets/proxy-logo.png");

    const pdfBuffer = await generateBadgePdf({
        participant: ticket.participant,
        ticket,
        logoDataUri,
        eventTitle: "Congreso Proxy 2026",
        eventSubtitle: "Hermosillo, Sonora · 26 de octubre",
        footerLine: "Congreso Proxy · Gafete de acceso",
    });

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `inline; filename="gafete-${ticket.folio}.pdf"`);
    return res.send(pdfBuffer);
});

router.get("/:id/badge.html", requireAuth(), requireRole("ADMIN"), async (req, res) => {
    const ticketId = Number(req.params.id);
    if (!ticketId) return res.status(400).json({ message: "Invalid ticket id" });

    const ticket = await prisma.ticket.findUnique({
        where: { id: ticketId },
        include: { participant: true },
    });
    if (!ticket) return res.status(404).json({ message: "Ticket not found" });

    const logoDataUri = await fileToDataUri("src/assets/proxy-logo.png");

    // OJO: importamos la función "interna" render o duplicamos el render aquí.
    // Para hacerlo simple: en badgePdf.service.js exporta renderHtml (abajo te digo cómo).
    const { html } = await import("../services/badgeHtml.service.js");
    const rendered = await html({ participant: ticket.participant, ticket, logoDataUri });

    res.setHeader("Content-Type", "text/html; charset=utf-8");
    return res.send(rendered);
});

router.get("/:id/debug", requireAuth(), requireRole("ADMIN"), async (req, res) => {
    const ticketId = Number(req.params.id);

    const ticket = await prisma.ticket.findUnique({
        where: { id: ticketId },
        include: { participant: true },
    });

    if (!ticket) return res.status(404).json({ message: "Ticket not found" });

    res.setHeader("Content-Type", "text/html; charset=utf-8");
    return res.send(`
    <h2>DEBUG TICKET</h2>
    <p><b>TicketId:</b> ${ticket.id}</p>
    <p><b>Folio:</b> ${ticket.folio}</p>
    <p><b>QR Token:</b> ${ticket.qrToken}</p>
    <hr/>
    <h3>Participant</h3>
    <pre>${escapeHtml(JSON.stringify(ticket.participant, null, 2))}</pre>
  `);
});

function escapeHtml(s) {
    return String(s)
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;");
}


export default router;
