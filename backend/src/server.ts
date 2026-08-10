import { app } from "./app.js";
import { env } from "./config/env.js";
import { prisma } from "./db/prisma.js";

const server = app.listen(env.PORT, () => {
    console.log(JSON.stringify({ level: "info", message: "API iniciada", port: env.PORT, environment: env.NODE_ENV }));
});

async function shutdown(signal: string) {
    console.log(JSON.stringify({ level: "info", message: "Cerrando API", signal }));
    server.close(async () => {
        await prisma.$disconnect();
        process.exit(0);
    });
    setTimeout(() => process.exit(1), 10_000).unref();
}

process.on("SIGINT", () => void shutdown("SIGINT"));
process.on("SIGTERM", () => void shutdown("SIGTERM"));