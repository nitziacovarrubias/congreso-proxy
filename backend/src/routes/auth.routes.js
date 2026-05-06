import { Router } from "express";
import bcrypt from "bcrypt";
import { prisma } from "../db/prisma.js";
import { signToken } from "../utils/jwt.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();

// POST /auth/login
router.post("/login", async (req, res) => {
    const { email, password } = req.body || {};

    if (!email || !password) {
        return res.status(400).json({ message: "email and password are required" });
    }

    const user = await prisma.user.findUnique({
        where: { email },
        select: { id: true, email: true, passwordHash: true, role: true },
    });

    if (!user) return res.status(401).json({ message: "Invalid credentials" });

    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) return res.status(401).json({ message: "Invalid credentials" });

    const token = signToken({ sub: user.id, role: user.role });

    return res.json({
        token,
        user: { id: user.id, email: user.email, role: user.role },
    });
});

// GET /auth/me
router.get("/me", requireAuth(), async (req, res) => {
    return res.json({ user: req.user });
});

export default router;
