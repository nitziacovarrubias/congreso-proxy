import { prisma } from "../db/prisma.js";

export async function list(req, res) {
    try {
        const q = (req.query.q || "").toString().trim();

        const where = q
            ? {
                OR: [
                    { fullName: { contains: q, mode: "insensitive" } },
                    { email: { contains: q, mode: "insensitive" } },
                    {
                        ticket: {
                            folio: { contains: q, mode: "insensitive" },
                        },
                    },
                ],
            }
            : {};

        const items = await prisma.participant.findMany({
            where,
            orderBy: { id: "desc" },
            include: {
                ticket: {
                    select: {
                        id: true,
                        folio: true,
                        package: true,
                        isActive: true,
                    },
                },
            },
        });

        res.json({ items });
    } catch (err) {
        res.status(500).json({
            message: "Could not list participants",
            detail: String(err?.message || err),
        });
    }
}
