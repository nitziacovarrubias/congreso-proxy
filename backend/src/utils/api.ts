import type { Response } from "express";

export type ErrorDetails = unknown;

export function sendSuccess<T>(
    res: Response,
    data: T,
    message = "Operación completada",
    status = 200,
) {
    return res.status(status).json({
        success: true,
        data,
        message,
        requestId: res.req.requestId,
    });
}

export function sendError(
    res: Response,
    status: number,
    code: string,
    message: string,
    details: ErrorDetails = null,
) {
    return res.status(status).json({
        success: false,
        message,
        error: { code, details },
        requestId: res.req.requestId,
    });
}