import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import QRCode from "qrcode";
import sharp from "sharp";
import { PDFDocument, rgb } from "pdf-lib";
import { prisma } from "../db/prisma.js";
import { AppError } from "../utils/errors.js";
import { escapeXml } from "../utils/text.js";
import { readAsset } from "./storage.service.js";

export const BADGE_SIZE = {
    widthMm: 100,
    heightMm: 150,
    dpi: 300,
    widthPx: 1181,
    heightPx: 1772,
} as const;

const backendRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

function mmToPoints(mm: number) {
    return (mm / 25.4) * 72;
}

function dataUri(contents: Buffer, mime: string) {
    return `data:${mime};base64,${contents.toString("base64")}`;
}

function mimeForPath(filePath: string) {
    const ext = path.extname(filePath).toLowerCase();
    if (ext === ".svg") return "image/svg+xml";
    if (ext === ".jpg" || ext === ".jpeg") return "image/jpeg";
    if (ext === ".webp") return "image/webp";
    return "image/png";
}

function nameLines(fullName: string) {
    if (fullName.length <= 24) return [fullName];
    const words = fullName.split(/\s+/);
    let first = "";
    let second = "";
    for (const word of words) {
        if ((`${first} ${word}`).trim().length <= 24 && !second) first = `${first} ${word}`.trim();
        else second = `${second} ${word}`.trim();
    }
    return [first, second].filter(Boolean).slice(0, 2);
}

async function getBadgeRegistration(registrationId: string) {
    const registration = await prisma.registration.findFirst({
        where: { id: registrationId, deletedAt: null },
        include: { badge: true, package: true, event: true },
    });
    if (!registration) throw new AppError(404, "REGISTRATION_NOT_FOUND", "No se encontró el participante.");
    if (registration.status !== "CONFIRMED") {
        throw new AppError(409, "REGISTRATION_NOT_CONFIRMED", "El carnet solo está disponible para participantes confirmados.");
    }
    if (!registration.badge || registration.badge.status !== "ACTIVE") {
        throw new AppError(409, "BADGE_NOT_ACTIVE", "El participante no tiene un carnet activo.");
    }
    return registration;
}

export async function renderBadgePng(registrationId: string) {
    const registration = await getBadgeRegistration(registrationId);
    const fullName = [registration.firstName, registration.lastName, registration.secondLastName].filter(Boolean).join(" ");
    const lines = nameLines(fullName);
    const qrData = await QRCode.toDataURL(registration.badge!.qrToken, {
        errorCorrectionLevel: "H",
        width: 600,
        margin: 2,
        color: { dark: "#06152a", light: "#ffffff" },
    });
    const background = await readAsset(registration.package.badgeBackgroundPath);
    const backgroundUri = dataUri(background, mimeForPath(registration.package.badgeBackgroundPath));
    const logo = await readFile(path.join(backendRoot, "public", "proxy-logo.png"));
    const logoUri = dataUri(logo, "image/png");
    const secondLine = lines[1]
        ? `<text x="590.5" y="1035" text-anchor="middle" class="name">${escapeXml(lines[1])}</text>`
        : "";

    const svg = `
  <svg width="${BADGE_SIZE.widthPx}" height="${BADGE_SIZE.heightPx}" viewBox="0 0 ${BADGE_SIZE.widthPx} ${BADGE_SIZE.heightPx}" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <filter id="shadow"><feDropShadow dx="0" dy="18" stdDeviation="24" flood-color="#001020" flood-opacity=".28"/></filter>
      <style>
        .label{font-family:Arial,sans-serif;font-size:27px;font-weight:700;letter-spacing:7px;fill:#b7dcff}
        .name{font-family:Arial,sans-serif;font-size:64px;font-weight:800;fill:#fff}
        .package{font-family:Arial,sans-serif;font-size:36px;font-weight:800;letter-spacing:5px;fill:#06152a}
        .folio{font-family:Arial,sans-serif;font-size:28px;font-weight:700;letter-spacing:3px;fill:#dceeff}
      </style>
    </defs>
    <image href="${backgroundUri}" width="1181" height="1772" preserveAspectRatio="xMidYMid slice"/>
    <rect x="56" y="56" width="1069" height="1660" rx="48" fill="none" stroke="rgba(255,255,255,.40)" stroke-width="3"/>
    <image href="${logoUri}" x="421" y="120" width="339" height="190" preserveAspectRatio="xMidYMid meet"/>
    <text x="590.5" y="360" text-anchor="middle" class="label">CONGRESO PROXY ${escapeXml(registration.event.edition)}</text>
    <g filter="url(#shadow)">
      <rect x="133" y="535" width="915" height="850" rx="58" fill="#06152a" fill-opacity=".76" stroke="#fff" stroke-opacity=".28" stroke-width="3"/>
      <text x="590.5" y="830" text-anchor="middle" class="label">PARTICIPANTE</text>
      <text x="590.5" y="955" text-anchor="middle" class="name">${escapeXml(lines[0] ?? fullName)}</text>
      ${secondLine}
      <rect x="282" y="1130" width="617" height="88" rx="44" fill="#d9efff"/>
      <text x="590.5" y="1187" text-anchor="middle" class="package">${escapeXml(registration.packageNameSnapshot)}</text>
    </g>
    <rect x="373" y="1272" width="435" height="435" rx="32" fill="#fff"/>
    <image href="${qrData}" x="390" y="1289" width="401" height="401"/>
    <text x="590.5" y="1740" text-anchor="middle" class="folio">${escapeXml(registration.folio)}</text>
  </svg>`;

    return sharp(Buffer.from(svg)).png({ compressionLevel: 9, adaptiveFiltering: true }).toBuffer();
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
            status: "CONFIRMED",
            deletedAt: null,
            badge: { status: "ACTIVE" },
            ...(filters.packageId ? { packageId: filters.packageId } : {}),
            ...(filters.registrationIds?.length ? { id: { in: filters.registrationIds } } : {}),
        },
        include: { package: true },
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
    pdf.setSubject("Carnets en tamaño real 100 × 150 mm");
    return Buffer.from(await pdf.save());
}