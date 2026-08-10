import { randomUUID } from "node:crypto";
import type { NextFunction, Request, Response } from "express";

export function requestContext(req: Request, res: Response, next: NextFunction) {
    const incoming = req.header("x-request-id");
    req.requestId = incoming && incoming.length <= 100 ? incoming : randomUUID();
    res.setHeader("x-request-id", req.requestId);
    const started = performance.now();

    res.on("finish", () => {
        const log = {
            level: res.statusCode >= 500 ? "error" : "info",
            requestId: req.requestId,
            method: req.method,
            path: req.originalUrl.split("?")[0],
            status: res.statusCode,
            durationMs: Math.round(performance.now() - started),
        };
        console.log(JSON.stringify(log));
    });

    next();
}