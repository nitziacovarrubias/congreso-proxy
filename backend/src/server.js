import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import authRoutes from "./routes/auth.routes.js";
import participantsRoutes from "./routes/participants.routes.js";
import sessionsRoutes from "./routes/sessions.routes.js";
import attendanceRoutes from "./routes/attendance.routes.js";
import ticketsRoutes from "./routes/tickets.routes.js";
import checkinRoutes from "./routes/checkin.routes.js";
import scanRoutes from "./routes/scan.routes.js";

dotenv.config();

const app = express();

app.use(express.json());

app.use(
    cors({
        origin: process.env.CORS_ORIGIN || "http://localhost:5173",
    })
);

app.get("/health", (req, res) => {
    res.json({
        ok: true,
        service: "backend",
        timestamp: new Date().toISOString(),
    });
});


const PORT = process.env.PORT || 4000;

app.use(participantsRoutes);
app.use("/auth", authRoutes);
app.use("/sessions", sessionsRoutes);
app.use("/attendance", attendanceRoutes);
app.use("/tickets", ticketsRoutes);
app.use("/checkin", checkinRoutes);
app.use("/scan", scanRoutes);
app.use("/attendance", attendanceRoutes);

app.listen(PORT, () => {
    console.log(`Backend running on http://localhost:${PORT}`);
});
