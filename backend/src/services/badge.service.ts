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

async function readBadgeBackground(packageSlug: string, configuredPath: string) {
  try {
    return {
      contents: await readAsset(configuredPath),
      path: configuredPath,
    };
  } catch {
    const fallbackPath = `src/assets/badge-backgrounds/${packageSlug}.svg`;
    try {
      return {
        contents: await readAsset(fallbackPath),
        path: fallbackPath,
      };
    } catch {
      const defaultPath = "src/assets/badge-backgrounds/megabyte.svg";
      return {
        contents: await readAsset(defaultPath),
        path: defaultPath,
      };
    }
  }
}

function fallbackBackgroundSvg(packageName: string) {
  return Buffer.from(`
    <svg xmlns="http://www.w3.org/2000/svg" width="1000" height="1500" viewBox="0 0 1000 1500">
      <defs>
        <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
          <stop stop-color="#061b35"/>
          <stop offset=".55" stop-color="#0d4d7c"/>
          <stop offset="1" stop-color="#1769aa"/>
        </linearGradient>
        <pattern id="grid" width="70" height="70" patternUnits="userSpaceOnUse">
          <path d="M70 0H0v70" fill="none" stroke="#8fd2ff" stroke-opacity=".10" stroke-width="2"/>
        </pattern>
      </defs>
      <rect width="1000" height="1500" fill="url(#bg)"/>
      <rect width="1000" height="1500" fill="url(#grid)"/>
      <circle cx="150" cy="180" r="280" fill="#65c7ff" opacity=".12"/>
      <path d="M0 1260 1000 940v560H0z" fill="#031226" opacity=".58"/>
      <text x="500" y="1320" text-anchor="middle" font-family="Arial,sans-serif" font-size="58" font-weight="800" fill="#dceeff" letter-spacing="8">${escapeXml(packageName)}</text>
    </svg>
  `);
}

async function imageDataUri(contents: Buffer, mime: string, options?: { width?: number; height?: number; fit?: "cover" | "contain" }) {
  let pipeline = sharp(contents, { limitInputPixels: false });
  if (options?.width || options?.height) {
    pipeline = pipeline.resize({
      width: options.width,
      height: options.height,
      fit: options.fit ?? "cover",
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    });
  }
  const png = await pipeline.png().toBuffer();
  return dataUri(png, "image/png");
}

async function badgeBackgroundDataUri(contents: Buffer, mime: string, packageName: string) {
  try {
    return await imageDataUri(contents, mime, {
      width: BADGE_SIZE.widthPx,
      height: BADGE_SIZE.heightPx,
      fit: "cover",
    });
  } catch {
    return imageDataUri(fallbackBackgroundSvg(packageName), "image/svg+xml", {
      width: BADGE_SIZE.widthPx,
      height: BADGE_SIZE.heightPx,
      fit: "cover",
    });
  }
}

async function optionalLogoDataUri() {
  try {
    const logo = await readFile(path.join(backendRoot, "public", "proxy-logo.png"));
    return await imageDataUri(logo, "image/png", { width: 339, height: 190, fit: "contain" });
  } catch {
    return "";
  }
}

type BadgeTheme = {
  slug: string;
  mode: "dark" | "light";
  primary: string;
  secondary: string;
  accent: string;
  background: string;
  text: string;
  muted: string;
  panel: string;
  panelOpacity: string;
  qrFrame: string;
  folioBackground: string;
};

function badgeTheme(packageSlug: string): BadgeTheme {
  const normalized = packageSlug.toLowerCase();
  if (normalized.includes("giga")) {
    return {
      slug: "gigabyte",
      mode: "light",
      primary: "#0b5bb8",
      secondary: "#63aef0",
      accent: "#1557c5",
      background: "#f7fbff",
      text: "#061a3c",
      muted: "#235d9e",
      panel: "#ffffff",
      panelOpacity: ".88",
      qrFrame: "#0b66d0",
      folioBackground: "#ffffff",
    };
  }
  if (normalized.includes("tera")) {
    return {
      slug: "terabyte",
      mode: "light",
      primary: "#5b31c9",
      secondary: "#9e79eb",
      accent: "#6d3bd3",
      background: "#fbfaff",
      text: "#071a3a",
      muted: "#6038bd",
      panel: "#ffffff",
      panelOpacity: ".90",
      qrFrame: "#6d3bd3",
      folioBackground: "#ffffff",
    };
  }
  if (normalized.includes("peta")) {
    return {
      slug: "petabyte",
      mode: "dark",
      primary: "#b84cff",
      secondary: "#ff7abf",
      accent: "#d35dff",
      background: "#060728",
      text: "#ffffff",
      muted: "#df97ff",
      panel: "#080b31",
      panelOpacity: ".72",
      qrFrame: "#c05dff",
      folioBackground: "#090a2a",
    };
  }
  return {
    slug: "megabyte",
    mode: "dark",
    primary: "#008eff",
    secondary: "#034fa8",
    accent: "#00a7ff",
    background: "#04142b",
    text: "#ffffff",
    muted: "#31aaff",
    panel: "#06152a",
    panelOpacity: ".58",
    qrFrame: "#00a7ff",
    folioBackground: "#075ab3",
  };
}

function themeBackground(theme: BadgeTheme, packageName: string) {
  if (theme.slug === "gigabyte") {
    return `
      <rect width="1181" height="1772" fill="#f8fbff"/>
      <path d="M0 0 C160 165 390 40 585 125 S970 245 1181 45 V0 Z" fill="${theme.secondary}" opacity=".35"/>
      <path d="M0 210 C200 70 390 160 600 85 S920 20 1181 150" fill="none" stroke="${theme.primary}" stroke-opacity=".18" stroke-width="6"/>
      <path d="M0 245 C210 115 390 195 610 125 S935 60 1181 190" fill="none" stroke="${theme.primary}" stroke-opacity=".13" stroke-width="4"/>
      <path d="M1181 760 C980 910 975 1220 1181 1375 V760 Z" fill="${theme.secondary}" opacity=".28"/>
      <path d="M0 1495 C240 1330 420 1390 600 1290 S970 1180 1181 1310 V1772 H0 Z" fill="${theme.secondary}" opacity=".30"/>
      <g fill="${theme.primary}" opacity=".10">
        ${dotGrid(760, 50, 10, 12, 16)}
        ${dotGrid(60, 1020, 8, 14, 15)}
      </g>
    `;
  }
  if (theme.slug === "terabyte") {
    return `
      <rect width="1181" height="1772" fill="#fbfaff"/>
      <path d="M0 0 H1181 V1772 H0 Z" fill="#ffffff"/>
      <path d="M0 80 L225 0 H315 L0 260 Z" fill="${theme.secondary}" opacity=".68"/>
      <path d="M0 175 L320 0 H380 L0 340 Z" fill="${theme.primary}" opacity=".23"/>
      <path d="M1181 1260 L930 1772 H1181 Z" fill="${theme.primary}" opacity=".78"/>
      <path d="M0 1485 C210 1360 390 1425 575 1320 S885 1195 1181 1285 V1772 H0 Z" fill="${theme.secondary}" opacity=".20"/>
      <path d="M0 1605 L1181 1240 V1772 H0 Z" fill="${theme.primary}" opacity=".78"/>
      <g fill="${theme.primary}" opacity=".14">
        ${dotGrid(20, 1040, 9, 18, 13)}
        ${dotGrid(880, 40, 7, 15, 15)}
      </g>
    `;
  }
  if (theme.slug === "petabyte") {
    return `
      <rect width="1181" height="1772" fill="#050622"/>
      <circle cx="590" cy="380" r="570" fill="#2b166e" opacity=".60"/>
      <circle cx="590" cy="380" r="760" fill="#090a32" opacity=".46"/>
      <circle cx="335" cy="850" r="410" fill="none" stroke="${theme.primary}" stroke-opacity=".16" stroke-width="2"/>
      <circle cx="930" cy="410" r="520" fill="none" stroke="${theme.secondary}" stroke-opacity=".12" stroke-width="2"/>
      <path d="M0 1440 L255 1270 H1181 V1772 H0 Z" fill="#080930" opacity=".70"/>
      <path d="M1181 0 C1050 250 1125 465 1181 700" fill="none" stroke="${theme.primary}" stroke-opacity=".25" stroke-width="3"/>
      <path d="M1181 40 C1010 290 1100 510 1181 760" fill="none" stroke="${theme.secondary}" stroke-opacity=".18" stroke-width="2"/>
      <g fill="${theme.secondary}" opacity=".55">
        ${dotGrid(980, 78, 6, 11, 16)}
      </g>
    `;
  }
  return `
    <rect width="1181" height="1772" fill="#031226"/>
    <linearGradient id="megabg" x1="0" y1="0" x2="1" y2="1">
      <stop stop-color="#021126"/>
      <stop offset=".55" stop-color="#062247"/>
      <stop offset="1" stop-color="#075ab3"/>
    </linearGradient>
    <rect width="1181" height="1772" fill="url(#megabg)"/>
    <path d="M0 1330 L290 1040 H1181 V1772 H0 Z" fill="#075ab3" opacity=".75"/>
    <path d="M930 1772 L1181 1260 V1772 Z" fill="#008eff" opacity=".20"/>
    ${circuitLines(theme.primary, ".58")}
    <path d="M186 710 H948 L1035 797" fill="none" stroke="${theme.secondary}" stroke-opacity=".55" stroke-width="2"/>
    <text x="500" y="1515" text-anchor="middle" font-family="Arial,sans-serif" font-size="1" fill="transparent">${escapeXml(packageName)}</text>
  `;
}

function dotGrid(x: number, y: number, columns: number, rows: number, gap: number) {
  const dots: string[] = [];
  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      dots.push(`<circle cx="${x + column * gap}" cy="${y + row * gap}" r="3"/>`);
    }
  }
  return dots.join("");
}

function circuitLines(color: string, opacity = ".48") {
  return `
    <g fill="none" stroke="${color}" stroke-opacity="${opacity}" stroke-width="2">
      <path d="M58 110 L172 110 L236 46 H428"/>
      <path d="M58 170 H245 L310 105 H470"/>
      <path d="M84 580 L84 440 L145 380 H300"/>
      <path d="M0 955 H115 L185 885 H355"/>
      <path d="M0 1285 H150 L240 1195 H420"/>
      <path d="M1020 150 H1080 V595 L1125 640"/>
      <path d="M1181 1245 H1090 L1030 1305 V1510"/>
      <path d="M885 1610 H590 L540 1660 H265"/>
      <circle cx="150" cy="110" r="7"/>
      <circle cx="255" cy="170" r="6"/>
      <circle cx="84" cy="580" r="7"/>
      <circle cx="185" cy="885" r="5"/>
      <circle cx="1030" cy="1305" r="6"/>
      <circle cx="540" cy="1660" r="6"/>
    </g>
  `;
}

function packageBand(theme: BadgeTheme, packageName: string) {
  if (theme.mode === "light") {
    return `
      <path d="M273 1030 H908 L944 1070 L908 1110 H273 L237 1070 Z" fill="#ffffff" stroke="${theme.primary}" stroke-width="4"/>
      <text x="590.5" y="1085" text-anchor="middle" class="package">${escapeXml(packageName)}</text>
    `;
  }
  return `
    <path d="M310 1028 H871 L914 1070 L871 1112 H310 L267 1070 Z" fill="none" stroke="${theme.primary}" stroke-width="3"/>
    <text x="590.5" y="1086" text-anchor="middle" class="package">${escapeXml(packageName)}</text>
  `;
}

function qrFrame(theme: BadgeTheme) {
  if (theme.mode === "light") {
    return `
      <rect x="347" y="1195" width="487" height="487" rx="34" fill="#ffffff" filter="url(#softShadow)"/>
      <path d="M350 1268 V1224 Q350 1195 379 1195 H424" fill="none" stroke="${theme.qrFrame}" stroke-width="5"/>
      <path d="M832 1268 V1224 Q832 1195 803 1195 H758" fill="none" stroke="${theme.qrFrame}" stroke-width="5"/>
      <path d="M350 1609 V1653 Q350 1682 379 1682 H424" fill="none" stroke="${theme.qrFrame}" stroke-width="5"/>
      <path d="M832 1609 V1653 Q832 1682 803 1682 H758" fill="none" stroke="${theme.qrFrame}" stroke-width="5"/>
    `;
  }
  return `
    <rect x="346" y="1194" width="489" height="489" rx="34" fill="#ffffff"/>
    <path d="M333 1267 V1218 Q333 1179 372 1179 H426" fill="none" stroke="${theme.qrFrame}" stroke-width="5"/>
    <path d="M848 1267 V1218 Q848 1179 809 1179 H755" fill="none" stroke="${theme.qrFrame}" stroke-width="5"/>
    <path d="M333 1610 V1659 Q333 1698 372 1698 H426" fill="none" stroke="${theme.qrFrame}" stroke-width="5"/>
    <path d="M848 1610 V1659 Q848 1698 809 1698 H755" fill="none" stroke="${theme.qrFrame}" stroke-width="5"/>
  `;
}

function nameText(lines: string[], fullName: string) {
  const first = escapeXml(lines[0] ?? fullName);
  const second = lines[1] ? escapeXml(lines[1]) : "";
  return second
    ? `<text x="590.5" y="780" text-anchor="middle" class="name">${first}</text><text x="590.5" y="895" text-anchor="middle" class="name">${second}</text>`
    : `<text x="590.5" y="835" text-anchor="middle" class="name">${first}</text>`;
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
  const theme = badgeTheme(registration.package.slug);
  let backgroundContents: Buffer;
  let backgroundPath = registration.package.badgeBackgroundPath;
  try {
    const background = await readBadgeBackground(registration.package.slug, registration.package.badgeBackgroundPath);
    backgroundContents = background.contents;
    backgroundPath = background.path;
  } catch {
    backgroundContents = fallbackBackgroundSvg(registration.packageNameSnapshot);
    backgroundPath = "fallback.svg";
  }
  const backgroundUri = await badgeBackgroundDataUri(backgroundContents, mimeForPath(backgroundPath), registration.packageNameSnapshot);
  const logoUri = await optionalLogoDataUri();

  const svg = `
  <svg width="${BADGE_SIZE.widthPx}" height="${BADGE_SIZE.heightPx}" viewBox="0 0 ${BADGE_SIZE.widthPx} ${BADGE_SIZE.heightPx}" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <filter id="softShadow"><feDropShadow dx="0" dy="18" stdDeviation="20" flood-color="#001020" flood-opacity=".22"/></filter>
      <filter id="textShadow"><feDropShadow dx="0" dy="8" stdDeviation="7" flood-color="#001020" flood-opacity="${theme.mode === "dark" ? ".55" : ".12"}"/></filter>
      <style>
        .event{font-family:Arial,sans-serif;font-size:30px;font-weight:800;letter-spacing:14px;fill:${theme.text}}
        .proxy{font-family:Arial,sans-serif;font-size:86px;font-weight:900;letter-spacing:2px;fill:${theme.text}}
        .edition{font-family:Arial,sans-serif;font-size:43px;font-weight:800;letter-spacing:24px;fill:${theme.primary}}
        .role{font-family:Arial,sans-serif;font-size:32px;font-weight:850;letter-spacing:11px;fill:#ffffff}
        .name{font-family:Arial,sans-serif;font-size:86px;font-weight:900;letter-spacing:1px;fill:${theme.text};filter:url(#textShadow)}
        .package{font-family:Arial,sans-serif;font-size:36px;font-weight:850;letter-spacing:12px;fill:${theme.mode === "light" ? theme.primary : theme.muted}}
        .folio{font-family:Arial,sans-serif;font-size:30px;font-weight:850;letter-spacing:5px;fill:${theme.text}}
      </style>
    </defs>
    ${themeBackground(theme, registration.packageNameSnapshot)}
    <image href="${backgroundUri}" width="1181" height="1772" preserveAspectRatio="xMidYMid slice" opacity="${theme.mode === "dark" ? ".18" : ".10"}"/>
    <rect x="40" y="40" width="1101" height="1692" rx="18" fill="none" stroke="${theme.primary}" stroke-opacity="${theme.mode === "dark" ? ".50" : ".22"}" stroke-width="3"/>
    ${theme.mode === "dark" ? `<rect x="88" y="512" width="1005" height="605" rx="34" fill="${theme.panel}" fill-opacity="${theme.panelOpacity}"/>` : ""}
    ${logoUri ? `<image href="${logoUri}" x="423" y="102" width="335" height="188" preserveAspectRatio="xMidYMid meet"/>` : ""}
    <text x="590.5" y="360" text-anchor="middle" class="event">CONGRESO</text>
    <text x="590.5" y="455" text-anchor="middle" class="proxy">PROXY</text>
    <line x1="380" y1="506" x2="485" y2="506" stroke="${theme.primary}" stroke-width="3"/>
    <text x="590.5" y="522" text-anchor="middle" class="edition">${escapeXml(registration.event.edition)}</text>
    <line x1="696" y1="506" x2="801" y2="506" stroke="${theme.primary}" stroke-width="3"/>
    <path d="M292 590 H889 L924 631 L889 672 H292 L257 631 Z" fill="${theme.primary}" opacity="${theme.mode === "dark" ? ".82" : ".94"}"/>
    <text x="590.5" y="645" text-anchor="middle" class="role">PARTICIPANTE</text>
    ${nameText(lines, fullName)}
    <line x1="284" y1="960" x2="536" y2="960" stroke="${theme.primary}" stroke-opacity=".70" stroke-width="3"/>
    <circle cx="590.5" cy="960" r="8" fill="${theme.primary}"/>
    <line x1="645" y1="960" x2="897" y2="960" stroke="${theme.primary}" stroke-opacity=".70" stroke-width="3"/>
    ${packageBand(theme, registration.packageNameSnapshot)}
    ${theme.mode === "dark" ? circuitLines(theme.primary, ".30") : ""}
    ${qrFrame(theme)}
    <image href="${qrData}" x="386" y="1234" width="409" height="409"/>
    <rect x="208" y="1690" width="765" height="58" rx="29" fill="${theme.folioBackground}" fill-opacity="${theme.mode === "light" ? ".88" : ".78"}"/>
    <text x="590.5" y="1731" text-anchor="middle" class="folio">${escapeXml(registration.folio)}</text>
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