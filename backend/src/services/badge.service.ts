import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { BadgeStyle } from "@prisma/client";
import QRCode from "qrcode";
import sharp from "sharp";
import { PDFDocument, rgb } from "pdf-lib";
import { prisma } from "../db/prisma.js";
import { AppError } from "../utils/errors.js";
import { escapeXml } from "../utils/text.js";

export const BADGE_SIZE = {
    widthMm: 70,
    heightMm: 90.59,
    dpi: 300,
    widthPx: 816,
    heightPx: 1056,
} as const;

const backendRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

const badgeStyles: Record<BadgeStyle, { label: string; file: string; color: string }> = {
    PINK: { label: "Rosa", file: "pink.svg", color: "#f05fd0" },
    PURPLE: { label: "Morado", file: "purple.svg", color: "#7b1ae7" },
    BLUE: { label: "Azul", file: "blue.svg", color: "#0947d3" },
    GREEN: { label: "Verde", file: "green.svg", color: "#5cc18d" },
};

// Four fixed templates; promises also collapse simultaneous first requests.
const templateCache: Partial<Record<BadgeStyle, Promise<Buffer>>> = {};
const MAX_WAITING_BADGES = 5;
const BADGE_WAIT_MS = 20_000;
let badgeRenderBusy = false;
const badgeRenderQueue: Array<{
    resolve: () => void;
    reject: (error: AppError) => void;
    timer: ReturnType<typeof setTimeout>;
}> = [];

async function withBadgeRenderSlot<T>(work: () => Promise<T>): Promise<T> {
    if (badgeRenderBusy) {
        if (badgeRenderQueue.length >= MAX_WAITING_BADGES) {
            throw new AppError(503, "BADGE_RENDER_BUSY", "Hay varias descargas de carnets en curso. Inténtalo de nuevo en unos segundos.");
        }
        await new Promise<void>((resolve, reject) => {
            const waiter = {
                resolve,
                reject,
                timer: setTimeout(() => {
                    const index = badgeRenderQueue.indexOf(waiter);
                    if (index !== -1) badgeRenderQueue.splice(index, 1);
                    reject(new AppError(503, "BADGE_RENDER_BUSY", "La generación de carnets está ocupada. Inténtalo de nuevo en unos segundos."));
                }, BADGE_WAIT_MS),
            };
            badgeRenderQueue.push(waiter);
        });
    } else {
        badgeRenderBusy = true;
    }

    try {
        return await work();
    } finally {
        const next = badgeRenderQueue.shift();
        if (next) {
            clearTimeout(next.timer);
            next.resolve();
        } else {
            badgeRenderBusy = false;
        }
    }
}

function mmToPoints(mm: number) {
    return (mm / 25.4) * 72;
}

function nameLines(fullName: string) {
    if (fullName.length <= 24) return [fullName];
    const words = fullName.split(/\s+/);
    if (words.length === 1) return words;

    let best = [words[0]!, words.slice(1).join(" ")];
    let smallestDifference = Number.POSITIVE_INFINITY;
    for (let index = 1; index < words.length; index += 1) {
        const first = words.slice(0, index).join(" ");
        const second = words.slice(index).join(" ");
        const difference = Math.abs(first.length - second.length);
        if (difference < smallestDifference) {
            best = [first, second];
            smallestDifference = difference;
        }
    }
    return best;
}

function nameFontSize(lines: string[]) {
    const longest = Math.max(...lines.map((line) => line.length), 1);
    if (longest > 28) return 36;
    if (longest > 23) return 42;
    if (longest > 18) return 48;
    return 56;
}

function packageLabel(packageName: string) {
    return packageName.replace(/^paquete\s+/i, "").trim().toUpperCase();
}

async function readBadgeTemplate(style: BadgeStyle) {
    const fileName = badgeStyles[style].file;
    const candidates = [
        path.join(process.cwd(), "src", "assets", "badge-templates", fileName),
        path.join(process.cwd(), "backend", "src", "assets", "badge-templates", fileName),
        path.join(backendRoot, "src", "assets", "badge-templates", fileName),
        path.join(backendRoot, "dist", "assets", "badge-templates", fileName),
    ];
    for (const candidate of candidates) {
        try {
            return await readFile(candidate);
        } catch {
            // Continue with the next runtime path.
        }
    }
    throw new AppError(500, "BADGE_TEMPLATE_NOT_FOUND", `No se encontró la plantilla de carnet ${badgeStyles[style].label}.`);
}

function fallbackTemplate(style: BadgeStyle) {
    const theme = badgeStyles[style];
    return Buffer.from(`
        <svg xmlns="http://www.w3.org/2000/svg" width="${BADGE_SIZE.widthPx}" height="${BADGE_SIZE.heightPx}" viewBox="0 0 ${BADGE_SIZE.widthPx} ${BADGE_SIZE.heightPx}">
            <rect width="816" height="1056" rx="18" fill="#050505"/>
            <rect x="16" y="16" width="784" height="1024" rx="18" fill="none" stroke="${theme.color}" stroke-width="3"/>
            <text x="610" y="160" transform="rotate(90 610 160)" font-family="Arial,sans-serif" font-size="86" font-weight="900" letter-spacing="8" fill="${theme.color}">ASISTENTE</text>
            <text x="72" y="880" font-family="Arial,sans-serif" font-size="86" font-weight="900" fill="${theme.color}">PROXY</text>
            <text x="158" y="927" font-family="Arial,sans-serif" font-size="28" font-weight="800" fill="${theme.color}">2026</text>
        </svg>
    `);
}

async function buildTemplatePng(style: BadgeStyle) {
    try {
        const template = await readBadgeTemplate(style);
        return await sharp(template, { limitInputPixels: 16_000_000 })
            .resize(BADGE_SIZE.widthPx, BADGE_SIZE.heightPx, { fit: "cover" })
            .png()
            .toBuffer();
    } catch (error) {
        if (error instanceof AppError) throw error;
        return sharp(fallbackTemplate(style), { limitInputPixels: 16_000_000 })
            .resize(BADGE_SIZE.widthPx, BADGE_SIZE.heightPx, { fit: "cover" })
            .png()
            .toBuffer();
    }
}

async function templatePng(style: BadgeStyle) {
    if (!templateCache[style]) templateCache[style] = buildTemplatePng(style);
    try {
        return await templateCache[style];
    } catch (error) {
        delete templateCache[style];
        throw error;
    }
}

function textOverlay(input: {
    fullName: string;
    packageName: string;
    folio: string;
    style: BadgeStyle;
}) {
    const theme = badgeStyles[input.style];
    const lines = nameLines(input.fullName.toUpperCase());
    const fontSize = nameFontSize(lines);
    const lineGap = Math.round(fontSize * 1.08);
    const firstY = lines.length === 1 ? 760 : 724;
    const nameMarkup = lines.map((line, index) => (
        `<text x="408" y="${firstY + index * lineGap}" text-anchor="middle" class="name">${escapeXml(line)}</text>`
    )).join("");

    return Buffer.from(`
        <svg xmlns="http://www.w3.org/2000/svg" width="${BADGE_SIZE.widthPx}" height="${BADGE_SIZE.heightPx}" viewBox="0 0 ${BADGE_SIZE.widthPx} ${BADGE_SIZE.heightPx}">
            <defs>
                <filter id="shadow"><feDropShadow dx="0" dy="4" stdDeviation="4" flood-color="#000000" flood-opacity=".9"/></filter>
                <filter id="glow"><feGaussianBlur stdDeviation="4" result="blur"/><feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
                <style>
                    .name{font-family:Arial,sans-serif;font-size:${fontSize}px;font-weight:900;letter-spacing:1px;fill:#ffffff;filter:url(#shadow)}
                    .package-caption{font-family:Arial,sans-serif;font-size:23px;font-weight:800;letter-spacing:3px;fill:#a9a9a9}
                    .package{font-family:Arial,sans-serif;font-size:48px;font-weight:900;letter-spacing:1px;fill:${theme.color};filter:url(#glow)}
                    .folio{font-family:Arial,sans-serif;font-size:24px;font-weight:500;letter-spacing:2px;fill:#b8b8b8}
                </style>
            </defs>

            <text x="252" y="194" text-anchor="middle" class="package-caption">PAQUETE</text>
            <text x="252" y="242" text-anchor="middle" class="package">${escapeXml(packageLabel(input.packageName))}</text>

            <line x1="72" y1="656" x2="154" y2="656" stroke="${theme.color}" stroke-width="3" filter="url(#glow)"/>
            <line x1="350" y1="656" x2="432" y2="656" stroke="${theme.color}" stroke-width="3" filter="url(#glow)"/>
            <text x="252" y="664" text-anchor="middle" class="folio">${escapeXml(input.folio)}</text>

            ${nameMarkup}
            <line x1="96" y1="824" x2="720" y2="824" stroke="${theme.color}" stroke-width="3" stroke-opacity=".9" filter="url(#glow)"/>
        </svg>
    `);
}

async function getBadgeRegistration(registrationId: string) {
    const registration = await prisma.registration.findFirst({
        where: { id: registrationId, deletedAt: null },
        include: { badge: true },
    });
    if (!registration) throw new AppError(404, "REGISTRATION_NOT_FOUND", "No se encontró el participante.");
    if (registration.financialStatus !== "PAID") {
        throw new AppError(409, "REGISTRATION_NOT_CONFIRMED", "El carnet solo está disponible para participantes confirmados.");
    }
    if (!registration.badge || registration.badge.status !== "ACTIVE") {
        throw new AppError(409, "BADGE_NOT_ACTIVE", "El participante no tiene un carnet activo.");
    }
    return registration;
}

export async function renderBadgePng(registrationId: string) {
    const registration = await getBadgeRegistration(registrationId);
    return withBadgeRenderSlot(async () => {
        const startedAt = Date.now();
        const diagnostics = process.env.BADGE_MEMORY_DIAGNOSTICS === "1" ? [] as Array<{
            stage: string; rssMb: number; heapUsedMb: number; externalMb: number; arrayBuffersMb: number;
        }> : null;
        const recordMemory = (stage: string) => {
            if (!diagnostics) return;
            const memory = process.memoryUsage();
            diagnostics.push({
                stage,
                rssMb: Math.round(memory.rss / 1048576),
                heapUsedMb: Math.round(memory.heapUsed / 1048576),
                externalMb: Math.round(memory.external / 1048576),
                arrayBuffersMb: Math.round(memory.arrayBuffers / 1048576),
            });
        };
        recordMemory("before");
        try {
            const style = registration.badge!.style;
            const base = await templatePng(style);
            recordMemory("template");
            const fullName = [registration.firstName, registration.lastName, registration.secondLastName].filter(Boolean).join(" ");
            const qr = await QRCode.toBuffer(registration.badge!.qrToken, {
                errorCorrectionLevel: "H",
                width: 350,
                margin: 2,
                color: { dark: "#000000", light: "#ffffff" },
            });
            recordMemory("qr");
            const overlay = textOverlay({
                fullName,
                packageName: registration.packageNameSnapshot,
                folio: registration.folio,
                style,
            });
            const png = await sharp(base)
                .composite([
                    { input: overlay, left: 0, top: 0 },
                    { input: qr, left: 77, top: 276 },
                ])
                .withMetadata({ density: BADGE_SIZE.dpi })
                .png({ compressionLevel: 9, adaptiveFiltering: true })
                .toBuffer();
            recordMemory("done");
            if (diagnostics) console.info(JSON.stringify({
                level: "info", message: "Badge PNG diagnostic", durationMs: Date.now() - startedAt,
                outputBytes: png.length, memory: diagnostics,
            }));
            return png;
        } catch (error) {
            recordMemory("error");
            if (diagnostics) console.error(JSON.stringify({
                level: "error", message: "Badge PNG diagnostic failed", durationMs: Date.now() - startedAt,
                memory: diagnostics,
            }));
            throw error;
        }
    });
}

export async function renderBadgePdf(registrationId: string) {
    const png = await renderBadgePng(registrationId);
    const pdf = await PDFDocument.create();
    const page = pdf.addPage([mmToPoints(BADGE_SIZE.widthMm), mmToPoints(BADGE_SIZE.heightMm)]);
    const embedded = await pdf.embedPng(png);
    page.drawImage(embedded, { x: 0, y: 0, width: page.getWidth(), height: page.getHeight() });
    return Buffer.from(await pdf.save());
}

function drawCutMarks(page: ReturnType<PDFDocument["addPage"]>, x: number, y: number, width: number, height: number) {
    const length = mmToPoints(4);
    const offset = mmToPoints(1.5);
    const color = rgb(0.25, 0.35, 0.45);
    const points = [
        [x, y], [x + width, y], [x, y + height], [x + width, y + height],
    ] as const;
    for (const [px, py] of points) {
        const sx = px === x ? -1 : 1;
        const sy = py === y ? -1 : 1;
        page.drawLine({ start: { x: px + sx * offset, y: py }, end: { x: px + sx * (offset + length), y: py }, thickness: 0.5, color });
        page.drawLine({ start: { x: px, y: py + sy * offset }, end: { x: px, y: py + sy * (offset + length) }, thickness: 0.5, color });
    }
}

export async function renderBatchBadgePdf(filters: { packageId?: string; registrationIds?: string[] }) {
    const registrations = await prisma.registration.findMany({
        where: {
            financialStatus: "PAID",
            deletedAt: null,
            badge: { status: "ACTIVE" },
            ...(filters.packageId ? { packageId: filters.packageId } : {}),
            ...(filters.registrationIds?.length ? { id: { in: filters.registrationIds } } : {}),
        },
        include: { package: true, badge: true },
        orderBy: [{ package: { displayOrder: "asc" } }, { lastName: "asc" }, { firstName: "asc" }],
    });
    if (!registrations.length) throw new AppError(404, "NO_BADGES", "No hay carnets activos para descargar.");

    const pdf = await PDFDocument.create();
    const letterLandscape: [number, number] = [792, 612];
    const cardWidth = mmToPoints(BADGE_SIZE.widthMm);
    const cardHeight = mmToPoints(BADGE_SIZE.heightMm);
    const gap = mmToPoints(8);
    const totalWidth = cardWidth * 2 + gap;
    const left = (letterLandscape[0] - totalWidth) / 2;
    const bottom = (letterLandscape[1] - cardHeight) / 2;

    for (let index = 0; index < registrations.length; index += 2) {
        const page = pdf.addPage(letterLandscape);
        const pair = registrations.slice(index, index + 2);
        for (let slot = 0; slot < pair.length; slot += 1) {
            const registration = pair[slot]!;
            const png = await renderBadgePng(registration.id);
            const embedded = await pdf.embedPng(png);
            const x = left + slot * (cardWidth + gap);
            page.drawImage(embedded, { x, y: bottom, width: cardWidth, height: cardHeight });
            drawCutMarks(page, x, bottom, cardWidth, cardHeight);
        }
    }

    pdf.setTitle("Carnets Congreso PROXY");
    pdf.setSubject("Carnets en tamaño real 70 x 90.59 mm");
    return Buffer.from(await pdf.save());
}
