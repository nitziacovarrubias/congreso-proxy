import { PrismaClient } from "@prisma/client";

declare global {
    var __proxyPrisma: PrismaClient | undefined;
}

export const prisma = globalThis.__proxyPrisma ?? new PrismaClient();

if (process.env.NODE_ENV !== "production") {
    globalThis.__proxyPrisma = prisma;
}