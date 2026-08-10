import { createHash, randomBytes } from "node:crypto";

export function randomToken(bytes = 32) {
    return randomBytes(bytes).toString("base64url");
}

export function sha256(value: string) {
    return createHash("sha256").update(value).digest("hex");
}

export function makeFolio(edition: string) {
    const shortEdition = edition.replace(/\D/g, "").slice(-2) || String(new Date().getUTCFullYear()).slice(-2);
    return `PX${shortEdition}-${randomBytes(5).toString("hex").toUpperCase()}`;
}