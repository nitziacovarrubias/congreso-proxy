import express from "express";
import cookieParser from "cookie-parser";
import cors from "cors";
import helmet from "helmet";
import swaggerUi from "swagger-ui-express";
import { allowedFrontendOrigins, env } from "./config/env.js";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler.js";
import { requestContext } from "./middleware/requestContext.js";
import { adminAttendanceRouter } from "./routes/adminAttendance.routes.js";
import { adminAuthRouter } from "./routes/adminAuth.routes.js";
import { adminBadgesRouter } from "./routes/adminBadges.routes.js";
import { adminRegistrationsRouter } from "./routes/adminRegistrations.routes.js";
import { adminActivitiesRouter } from "./routes/adminActivities.routes.js";
import { adminFinancialRouter } from "./routes/adminFinancial.routes.js";
import { adminUsersRouter } from "./routes/adminUsers.routes.js";
import { publicRouter } from "./routes/public.routes.js";
import { openApiDocument } from "./openapi.js";
import { sendSuccess } from "./utils/api.js";

export const app = express();

app.set("trust proxy", env.TRUST_PROXY);
app.disable("x-powered-by");
app.use(requestContext);
app.use(
    helmet({
        crossOriginResourcePolicy: { policy: "cross-origin" },
        contentSecurityPolicy: env.NODE_ENV === "production" ? undefined : false,
    }),
);
app.use(
    cors({
        origin(origin, callback) {
            if (!origin || allowedFrontendOrigins.includes(origin)) return callback(null, true);
            return callback(new Error("Origen no permitido por CORS"));
        },
        credentials: true,
        methods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
        allowedHeaders: ["Content-Type", "X-CSRF-Token", "X-Action-Authorization", "X-Registration-Token", "Idempotency-Key", "X-Request-Id"],
    }),
);
app.use(cookieParser());
app.use(express.json({ limit: "250kb" }));
app.use(express.urlencoded({ extended: false, limit: "100kb" }));

app.get("/api/health", (_req, res) =>
    sendSuccess(res, { service: "congreso-proxy-api", status: "ok", timestamp: new Date().toISOString() }),
);
app.get("/api/openapi.json", (_req, res) => res.json(openApiDocument));
app.use("/api/docs", swaggerUi.serve, swaggerUi.setup(openApiDocument));
app.use("/api/public", publicRouter);
app.use("/api/admin/auth", adminAuthRouter);
app.use("/api/admin/registrations", adminRegistrationsRouter);
app.use("/api/admin/badges", adminBadgesRouter);
app.use("/api/admin/attendance-sessions", adminAttendanceRouter);
app.use("/api/admin/activities", adminActivitiesRouter);
app.use("/api/admin/financials", adminFinancialRouter);
app.use("/api/admin/users", adminUsersRouter);

app.use(notFoundHandler);
app.use(errorHandler);
