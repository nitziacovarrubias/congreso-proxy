import "dotenv/config";
import bcrypt from "bcrypt";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const seedPassword = process.env.ADMIN_SEED_PASSWORD;
const seedPin = process.env.ADMIN_CONFIRMATION_PIN;
const seedEmail = (process.env.ADMIN_SEED_EMAIL || "admin@proxy.com").trim().toLowerCase();

if (!seedPassword || seedPassword.length < 10) {
    throw new Error("Define ADMIN_SEED_PASSWORD con al menos 10 caracteres antes de ejecutar el seed.");
}
if (!seedPin || seedPin.length < 4 || seedPin.length > 12) {
    throw new Error("Define ADMIN_CONFIRMATION_PIN con 4 a 12 caracteres antes de ejecutar el seed.");
}

const packages = [
    {
        slug: "megabyte",
        name: "MEGABYTE",
        description: "Acceso a conferencias.",
        price: "700.00",
        color: "#075ff0",
        badgeBackgroundPath: "src/assets/badge-backgrounds/megabyte.svg",
        displayOrder: 1,
    },
    {
        slug: "gigabyte",
        name: "GIGABYTE",
        description: "Acceso a conferencias y taller o visita industrial.",
        price: "900.00",
        color: "#16c9c0",
        badgeBackgroundPath: "src/assets/badge-backgrounds/gigabyte.svg",
        displayOrder: 2,
    },
    {
        slug: "terabyte",
        name: "TERABYTE",
        description: "Conferencias, talleres, visita industrial, eventos sociales y kit de bienvenida.",
        price: "980.00",
        color: "#8424e8",
        badgeBackgroundPath: "src/assets/badge-backgrounds/terabyte.svg",
        displayOrder: 3,
    },
    {
        slug: "petabyte",
        name: "PETABYTE",
        description: "Conferencias, talleres, visita industrial, eventos sociales y Kit DELUXE.",
        price: "1150.00",
        color: "#075ef1",
        badgeBackgroundPath: "src/assets/badge-backgrounds/petabyte.svg",
        displayOrder: 4,
    },
];

async function main() {
    const currentEvent = await prisma.event.findFirst({ where: { edition: "2026" } });
    const event = currentEvent
        ? await prisma.event.update({
            where: { id: currentEvent.id },
            data: {
                name: "Congreso PROXY",
                description: "Congreso universitario de tecnología, innovación y comunidad.",
                startDate: new Date("2026-10-26T15:00:00.000Z"),
                endDate: new Date("2026-10-30T22:00:00.000Z"),
                location: "Auditorio de Teatro COBACH Villa de Seris, Hermosillo, Sonora, México",
                timezone: "America/Hermosillo",
                registrationOpen: true,
                isActive: true,
            },
        })
        : await prisma.event.create({
            data: {
                name: "Congreso PROXY",
                edition: "2026",
                description: "Congreso universitario de tecnología, innovación y comunidad.",
                startDate: new Date("2026-10-26T15:00:00.000Z"),
                endDate: new Date("2026-10-30T22:00:00.000Z"),
                location: "Auditorio de Teatro COBACH Villa de Seris, Hermosillo, Sonora, México",
                timezone: "America/Hermosillo",
                registrationOpen: true,
                isActive: true,
            },
        });

    for (const item of packages) {
        await prisma.package.upsert({
            where: { eventId_slug: { eventId: event.id, slug: item.slug } },
            update: {
                name: item.name,
                description: item.description,
                color: item.color,
                displayOrder: item.displayOrder,
                isActive: true,
            },
            create: { ...item, eventId: event.id, currency: "MXN" },
        });
    }

    const [passwordHash, pinHash] = await Promise.all([
        bcrypt.hash(seedPassword!, 12),
        bcrypt.hash(seedPin!, 12),
    ]);

    const admin = await prisma.adminUser.upsert({
        where: { email: seedEmail },
        update: { passwordHash, pinHash, role: "SUPER_ADMIN", isActive: true },
        create: { email: seedEmail, passwordHash, pinHash, role: "SUPER_ADMIN" },
        select: { id: true, email: true, role: true },
    });

    console.log(JSON.stringify({ event: { id: event.id, edition: event.edition }, packages: packages.length, admin }));
}

main()
    .catch((error) => {
        console.error(error instanceof Error ? error.message : error);
        process.exitCode = 1;
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
