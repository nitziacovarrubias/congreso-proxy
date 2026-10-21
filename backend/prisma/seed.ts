import "dotenv/config";
import bcrypt from "bcrypt";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const seedPassword = process.env.ADMIN_SEED_PASSWORD;
const seedEmail = (process.env.ADMIN_SEED_EMAIL || "admin@proxy.com").trim().toLowerCase();
const seedFullName = (process.env.ADMIN_SEED_FULL_NAME || "Administración Congreso PROXY").trim();
const seedPhone = process.env.ADMIN_SEED_PHONE?.trim() || null;

if (!seedPassword || seedPassword.length < 10) {
    throw new Error("Define ADMIN_SEED_PASSWORD con al menos 10 caracteres antes de ejecutar el seed.");
}

const packages = [
    { slug: "byte", name: "BYTE", description: "Acceso a conferencias para preparatoria.", price: "400.00", color: "#075ff0", displayOrder: -2 },
    { slug: "kilobyte", name: "KILOBYTE", description: "Conferencias y un taller a elección para preparatoria.", price: "500.00", color: "#7c3aed", displayOrder: -1 },
    {
        slug: "megabyte",
        name: "MEGABYTE",
        description: "Conferencias, un taller, una visita industrial, eventos sociales y constancia.",
        price: "600.00",
        color: "#1769aa",
        displayOrder: 1,
    },
    {
        slug: "gigabyte",
        name: "GIGABYTE",
        description: "Más aprendizaje con talleres incluidos.",
        price: "1150.00",
        color: "#168aad",
        displayOrder: 2,
    },
    {
        slug: "terabyte",
        name: "TERABYTE",
        description: "La mejor relación valor/precio.",
        price: "1300.00",
        color: "#2f6fd0",
        displayOrder: 3,
    },
    {
        slug: "petabyte",
        name: "PETABYTE",
        description: "La experiencia completa PROXY.",
        price: "1500.00",
        color: "#2444a7",
        displayOrder: 4,
    },
];

const activities = [
    ...["Storytelling", "Visión por computadora", "Sistemas distribuidos", "React básico + bonus de IA", "Ethical Hacking"].map((name, index) => ({ type: "WORKSHOP" as const, name, capacity: 35, displayOrder: index + 1 })),
    ...[
        ["Interlogic", 30], ["Coforge", 30], ["Aviada", 30], ["Intugo", 30],
        ["Pinnacle Aerospace", 25], ["Compuproveedores", 35],
    ].map(([name, capacity], index) => ({ type: "VISIT" as const, name: String(name), capacity: Number(capacity), displayOrder: index + 1 })),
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

    const passwordHash = await bcrypt.hash(seedPassword!, 12);

    const admin = await prisma.adminUser.upsert({
        where: { email: seedEmail },
        update: { username: seedEmail, passwordHash, fullName: seedFullName, phone: seedPhone, role: "SUPER_ADMIN", isActive: true },
        create: { username: seedEmail, email: seedEmail, passwordHash, fullName: seedFullName, phone: seedPhone, role: "SUPER_ADMIN" },
        select: { id: true, username: true, email: true, role: true },
    });

    for (const activity of activities) {
        await prisma.activity.upsert({
            where: { eventId_type_name: { eventId: event.id, type: activity.type, name: activity.name } },
            update: {},
            create: { ...activity, eventId: event.id },
        });
    }

    console.log(JSON.stringify({ event: { id: event.id, edition: event.edition }, packages: packages.length, activities: activities.length, admin }));
}

main()
    .catch((error) => {
        console.error(error instanceof Error ? error.message : error);
        process.exitCode = 1;
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
