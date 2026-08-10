export function escapeXml(value: string) {
    return value
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&apos;");
}

export function csvCell(value: unknown) {
    const text = value == null ? "" : String(value);
    return `"${text.replaceAll('"', '""')}"`;
}

export function cleanOptional(value: unknown) {
    if (typeof value !== "string") return undefined;
    const clean = value.trim();
    return clean.length ? clean : undefined;
}