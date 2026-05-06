import fs from "fs/promises";
import path from "path";
import { chromium } from "playwright";
import QRCode from "qrcode";

function careerLabel(code) {
    if (code === "ING_SISTEMAS_COMPUTACIONALES") return "Ing. en Sistemas Computacionales";
    return code || "";
}

function render(template, data) {
    let html = template;

    // Bloque condicional ITH
    const ifIthRegex = /{{#IF_ITH}}([\s\S]*?){{\/IF_ITH}}/g;
    html = html.replace(ifIthRegex, data.isIth ? "$1" : "");

    // Reemplazo simple de llaves
    for (const [k, v] of Object.entries(data)) {
        html = html.replaceAll(`{{${k}}}`, v ?? "");
    }

    return html;
}

export async function generateBadgePdf({
    participant,
    ticket,
    logoDataUri,
    eventTitle = "Congreso Proxy 2026",
    eventSubtitle = "Hermosillo, Sonora · 26 de octubre",
    footerLine = "Congreso Proxy · Acceso y asistencia",
}) {
    const templatePath = path.resolve("src/templates/badge.html");
    const template = await fs.readFile(templatePath, "utf8");

    const qrDataUri = await QRCode.toDataURL(ticket.qrToken, {
        errorCorrectionLevel: "M",
        margin: 1,
        scale: 8,
    });

    const isIth = participant.type === "ITH_STUDENT";

    const html = render(template, {
        LOGO_DATA_URI: logoDataUri,
        QR_DATA_URI: qrDataUri,
        EVENT_TITLE: eventTitle,
        EVENT_SUBTITLE: eventSubtitle,
        PARTICIPANT_TAG: isIth ? "ESTUDIANTE ITH" : "PÚBLICO GENERAL",
        FULL_NAME: participant.fullName,
        EMAIL: participant.email,
        CONTROL_NUMBER: participant.controlNumber || "",
        SEMESTER: participant.semester ? String(participant.semester) : "",
        CAREER_LABEL: careerLabel(participant.career),
        FOLIO: ticket.folio,
        FOOTER_LINE: footerLine,
        isIth,
        IF_ITH: "", // placeholder, no usado directamente
        PACKAGE_NAME: ticket.packageName || "GENERAL",
    });

    const browser = await chromium.launch();
    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: "load" });

    const pdfBuffer = await page.pdf({
        printBackground: true,
        width: "100mm",
        height: "150mm",
        margin: { top: "0", right: "0", bottom: "0", left: "0" },
    });

    await browser.close();
    return pdfBuffer;
}
