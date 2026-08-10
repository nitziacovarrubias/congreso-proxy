import type { ErrorRequestHandler, RequestHandler } from "express";
import { Prisma } from "@prisma/client";
import { ZodError } from "zod";
import { AppError } from "../utils/errors.js";
import { sendError } from "../utils/api.js";

export const notFoundHandler: RequestHandler = (_req, res) => {
    sendError(res, 404, "ROUTE_NOT_FOUND", "La ruta solicitada no existe.");
};

export const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
    if (error instanceof AppError) {
        sendError(res, error.status, error.code, error.message, error.details);
        return;
    }

    if (error instanceof ZodError) {
        sendError(
            res,
            400,
            "VALIDATION_ERROR",
            "Revisa los datos enviados.",
            error.issues.map((issue) => ({ field: issue.path.join("."), message: issue.message })),
        );
        return;
    }

    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
        sendError(res, 409, "DUPLICATE_RECORD", "Ya existe un registro con esos datos.");
        return;
    }

    console.error(JSON.stringify({ level: "error", message: "Unhandled error", error: error instanceof Error ? error.message : "unknown" }));
    sendError(res, 500, "INTERNAL_ERROR", "Ocurrió un error inesperado. Intenta nuevamente.");
};