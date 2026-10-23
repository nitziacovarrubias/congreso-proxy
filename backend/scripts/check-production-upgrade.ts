import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { createHash } from "node:crypto";
import { readFile, readdir, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const prisma = new PrismaClient();
const releaseMigration = "20261023000100_attendance_session_management";
const tables = ["Event", "Package", "Registration", "Payment", "Badge", "Activity", "AttendanceSession", "AttendanceRecord",
    "AdminUser", "AuditLog", "ActionAuthorization", "User", "Participant", "Ticket", "Session", "SessionAccess", "CheckIn", "Attendance"];
type Snapshot = {
    version: 1; database: string;
    tables: Record<string, Record<string, string>>;
};

async function main() {
    const args = process.argv.slice(2);
    if (args.length && (args.length !== 2 || !["--save", "--compare"].includes(args[0]!))) {
        throw new Error("Uso: release:check [--save RUTA | --compare RUTA]");
    }
    const connection = new URL(process.env.DATABASE_URL!);
    const database = `${connection.hostname}:${connection.port || "5432"}${connection.pathname}`;
    console.log(`Base consultada: ${database} (credenciales ocultas)`);

    const migrationDir = resolve(dirname(fileURLToPath(import.meta.url)), "../prisma/migrations");
    const folders = (await readdir(migrationDir, { withFileTypes: true })).filter((entry) => entry.isDirectory());
    const diskMigrations = new Map<string, string>();
    for (const folder of folders) {
        const bytes = await readFile(resolve(migrationDir, folder.name, "migration.sql"));
        diskMigrations.set(folder.name, createHash("sha256").update(bytes).digest("hex"));
    }
    const applied = await prisma.$queryRaw<Array<{ migration_name: string; checksum: string; finished_at: Date | null; rolled_back_at: Date | null }>>`
        SELECT migration_name, checksum, finished_at, rolled_back_at FROM "_prisma_migrations" ORDER BY started_at`;
    const completed = new Set<string>();
    for (const migration of applied) {
        if (migration.rolled_back_at) continue;
        if (!migration.finished_at) throw new Error(`Hay una migración fallida o incompleta: ${migration.migration_name}. Detén la actualización.`);
        const expected = diskMigrations.get(migration.migration_name);
        if (!expected) throw new Error(`Falta una migración histórica en el código: ${migration.migration_name}. Detén la actualización.`);
        // Prisma admite archivos con finales de línea LF y CRLF. Solo se normalizan
        // saltos de línea; cualquier cambio real del SQL sigue bloqueando la revisión.
        if (expected !== migration.checksum) {
            const sql = await readFile(resolve(migrationDir, migration.migration_name, "migration.sql"), "utf8");
            const lf = sql.replace(/\r\n/g, "\n");
            const variants = [lf, lf.replace(/\n/g, "\r\n")].map((value) => createHash("sha256").update(value).digest("hex"));
            if (!variants.includes(migration.checksum)) throw new Error(`El contenido de una migración histórica cambió: ${migration.migration_name}. Detén la actualización.`);
        }
        completed.add(migration.migration_name);
    }
    const pending = [...diskMigrations.keys()].filter((name) => !completed.has(name));
    if (pending.some((name) => name !== releaseMigration)) {
        throw new Error(`Hay migraciones anteriores pendientes: ${pending.join(", ")}. Detén la actualización.`);
    }
    console.log(pending.length ? `Única migración pendiente: ${releaseMigration}` : "Migraciones al día.");

    const snapshot: Snapshot = { version: 1, database, tables: {} };
    await prisma.$transaction(async (tx) => {
        for (const table of tables) {
            // Los nombres provienen exclusivamente de la lista fija anterior.
            const rows = await tx.$queryRawUnsafe<Array<{ id: string; hash: string }>>(
                `SELECT t.id::text AS id, md5((to_jsonb(t) - 'nss' - 'shirtSize' - 'extraPermissions'${table === "AttendanceSession" ? " - 'deletedAt'" : ""})::text) AS hash FROM "${table}" t ORDER BY t.id`);
            snapshot.tables[table] = Object.fromEntries(rows.map((row) => [row.id, row.hash]));
        }
    }, { isolationLevel: "RepeatableRead", timeout: 30_000 });
    for (const table of ["Registration", "Payment", "Badge", "AttendanceRecord"]) {
        console.log(`${table}: ${Object.keys(snapshot.tables[table]!).length}`);
    }

    if (args[0] === "--save") {
        await writeFile(resolve(args[1]!), JSON.stringify(snapshot, null, 2), { flag: "wx" });
        console.log("Comprobación inicial guardada. Es una comparación de integridad; no sustituye el respaldo de la base.");
    }
    if (args[0] === "--compare") {
        const previous = JSON.parse(await readFile(resolve(args[1]!), "utf8")) as Snapshot;
        if (previous.version !== 1 || previous.database !== database || !previous.tables) throw new Error("La comprobación corresponde a otra base o tiene un formato incorrecto.");
        const differences: string[] = [];
        for (const table of tables) {
            const current = snapshot.tables[table]!;
            if (!previous.tables[table]) throw new Error(`La comprobación inicial no contiene ${table}.`);
            for (const [id, hash] of Object.entries(previous.tables[table]!)) {
                if (!(id in current)) differences.push(`${table}: falta el registro ${id}`);
                else if (current[id] !== hash) differences.push(`${table}: cambió el registro ${id}`);
            }
        }
        if (differences.length) throw new Error(`Hay diferencias respecto de la comprobación inicial (pueden incluir actividad legítima):\n${differences.slice(0, 20).join("\n")}\nRevisa las diferencias antes de continuar.`);
        console.log("OK: todos los datos anteriores siguen iguales, incluidos pagos, folios y códigos QR. Se permiten registros nuevos.");
    }

    const event = await prisma.event.findFirst({ where: { isActive: true }, orderBy: { startDate: "asc" }, select: { id: true, edition: true } });
    if (!event) throw new Error("No hay una edición activa. Detén la actualización y revisa la configuración.");
    const packages = await prisma.package.findMany({ where: { eventId: event.id, isActive: true }, orderBy: { displayOrder: "asc" }, select: { name: true, slug: true, price: true } });
    console.log(`Paquetes activos de la edición ${event.edition}: ${packages.map((pkg) => `${pkg.name} $${pkg.price}`).join("; ")}`);
    if (!pending.length && !["byte", "kilobyte"].every((slug) => packages.some((pkg) => pkg.slug === slug))) {
        throw new Error("No están activos BYTE y KILOBYTE en la edición utilizada por el sistema. Detén el despliegue y revisa la edición.");
    }
    if (!pending.length && packages.some((pkg) =>
        (pkg.slug === "byte" && !pkg.price.equals(400)) || (pkg.slug === "kilobyte" && !pkg.price.equals(500)))) {
        throw new Error("BYTE o KILOBYTE tienen un precio diferente de $400/$500. La migración conserva cualquier paquete preexistente; revisa Configuración antes de continuar.");
    }
    console.log("Revisión de solo lectura terminada correctamente.");
}

main().catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : "Falló la comprobación.");
    process.exitCode = 1;
}).finally(async () => prisma.$disconnect());
