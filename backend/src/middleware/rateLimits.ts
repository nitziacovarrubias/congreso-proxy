import { rateLimit } from "express-rate-limit";
import type { Request, Response } from "express";
import { sendError } from "../utils/api.js";

function handler(code: string, message: string) {
  return (_req: Request, res: Response) => sendError(res, 429, code, message);
}

export const loginRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  handler: handler("LOGIN_RATE_LIMIT", "Demasiados intentos. Espera unos minutos antes de volver a intentar."),
});

export const registrationRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 8,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  handler: handler("REGISTRATION_RATE_LIMIT", "Se recibieron demasiadas solicitudes desde este dispositivo."),
});

export const actionAuthorizationRateLimit = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: 8,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  handler: handler("PASSWORD_RATE_LIMIT", "Demasiados intentos de confirmación. Espera antes de volver a intentar."),
});
