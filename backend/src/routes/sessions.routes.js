import { Router } from "express";
import { prisma } from "../db/prisma.js";
import { requireAuth, requireRole } from "../middleware/auth.js";

const router = Router();

// POST /sessions (ADMIN) - crear sesión (Día 1, etc.)
router.post("/", requireAuth(), requireRole("ADMIN"), async (req, res) => {
    const { name, startsAt, endsAt } = req.body || {};
    if (!name) return res.status(400).json({ message: "name is required" });

    const session = await prisma.session.create({
        data: {
            name: String(name).trim(),
            startsAt: startsAt ? new Date(startsAt) : null,
            endsAt: endsAt ? new Date(endsAt) : null,
            isActive: true,
        },
    });

    return res.status(201).json({ session });
});

router.post("/:id/access", requireAuth(), requireRole("ADMIN"), async (req, res) => {
    const sessionId = Number(req.params.id);
    const { packages } = req.body || {}; // ["GIGABYTE","TERABYTE","PETABYTE"]

    if (!sessionId || !Array.isArray(packages)) {
        return res.status(400).json({ message: "packages array is required" });
    }

    // borra accesos previos y agrega los nuevos (simple y claro)
    await prisma.sessionAccess.deleteMany({ where: { sessionId } });

    await prisma.sessionAccess.createMany({
        data: packages.map((p) => ({ sessionId, package: p })),
        skipDuplicates: true,
    });

    const access = await prisma.sessionAccess.findMany({ where: { sessionId } });
    return res.json({ sessionId, access });
});


// GET /sessions (ADMIN/STAFF) - listar sesiones activas
router.get("/", requireAuth(), requireRole("ADMIN", "STAFF"), async (req, res) => {
    const sessions = await prisma.session.findMany({
        where: { isActive: true },
        orderBy: { id: "asc" },
    });

    return res.json({ sessions });
});

export default router;
