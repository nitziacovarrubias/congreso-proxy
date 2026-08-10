import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { env } from "../config/env.js";
import { AppError } from "../utils/errors.js";

const backendRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const storageRoot = path.resolve(backendRoot, env.STORAGE_LOCAL_PATH);

function safeBackendPath(relativePath: string) {
    const resolved = path.resolve(backendRoot, relativePath);
    if (!resolved.startsWith(`${backendRoot}${path.sep}`)) {
        throw new AppError(400, "INVALID_STORAGE_PATH", "La ruta de almacenamiento no es válida.");
    }
    return resolved;
}

export async function readAsset(relativePath: string) {
    try {
        return await readFile(safeBackendPath(relativePath));
    } catch {
        throw new AppError(500, "ASSET_NOT_FOUND", "No se pudo leer el fondo del carnet.");
    }
}

export async function saveBadgeBackground(packageId: string, extension: string, contents: Buffer) {
    const directory = path.join(storageRoot, "uploads", "badge-backgrounds");
    await mkdir(directory, { recursive: true });
    const safeExtension = extension.replace(/[^a-z0-9]/gi, "").toLowerCase();
    const fileName = `${packageId}-${Date.now()}.${safeExtension}`;
    const target = path.join(directory, fileName);
    await writeFile(target, contents, { flag: "wx" });
    return path.relative(backendRoot, target).split(path.sep).join("/");
}

export const storageInfo = {
    driver: env.STORAGE_DRIVER,
    uploadRoot: "storage/uploads/badge-backgrounds",
};