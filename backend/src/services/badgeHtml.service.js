import fs from "fs/promises";
import path from "path";
import QRCode from "qrcode";

function careerLabel(code) {
    if (code === "ING_SISTEMAS_COMPUTACIONALES") return "Ing. en Sistemas Computacionales";
    return code || "";
}

function render(template, data) {
    let html = template;
    html = html.replace(/{{#IF_ITH}}([\s\S]*?){{\/IF_ITH}}/g, data.isIth ? "$1" : "");
    for (const [k, v] of Object.entries(data)) {
        html = html.replaceAll(`{{${k}}}`, v ?? "");
    }
    return html;
}

export async function html({
    participant,
    ticket,
    logoDataUri,
    eventTitle = "Congreso Proxy 2026",
    eventSubtitle = "Hermosillo, Sonora · 26 de octubre",
    footerLine = "Congreso Proxy · Gafete de acceso",
}) {
    const templatePath = path.resolve(process.cwd(), "src/templates/badge.html");
    const template = await fs.readFile(templatePath, "utf8");

    const qrDataUri = await QRCode.toDataURL(ticket.qrToken, {
        errorCorrectionLevel: "M",
        margin: 1,
        scale: 8,
    });

    const isIth = participant.type === "ITH_STUDENT";

    return render(template, {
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
    });
}
