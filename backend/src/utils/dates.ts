export const EVENT_TIMEZONE = "America/Hermosillo";

export function formatHermosillo(date: Date, options: Intl.DateTimeFormatOptions = {}) {
    return new Intl.DateTimeFormat("es-MX", {
        timeZone: EVENT_TIMEZONE,
        dateStyle: "medium",
        timeStyle: "short",
        ...options,
    }).format(date);
}