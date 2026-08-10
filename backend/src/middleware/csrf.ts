import { timingSafeEqual } from "node:crypto";
import type { NextFunction, Request, Response } from "express";
import { CSRF_COOKIE } from "./auth.js";
import { sendError } from "../utils/api.js";

export function requireCsrf(req: Request, res: Response, next: NextFunction) {
    if (["GET", "HEAD", "OPTIONS"].includes(req.method)) return next();

    const cookieToken = req.cookies?.[CSRF_COOKIE] as string | undefined;
    const headerToken = req.header("x-csrf-token");

    if (!cookieToken || !headerToken) {
        return sendError(res, 403, "CSRF_REQUIRED", "La solicitud de seguridad expiró. Recarga la página.");
    }

    const cookieBuffer = Buffer.from(cookieToken);
    const headerBuffer = Buffer.from(headerToken);
    if (cookieBuffer.length !== headerBuffer.length || !timingSafeEqual(cookieBuffer, headerBuffer)) {
        return sendError(res, 403, "CSRF_INVALID", "La solicitud de seguridad no es válida.");
    }

    next();
}