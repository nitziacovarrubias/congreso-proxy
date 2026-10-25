const timeZone = "America/Hermosillo";

export function toAttendanceDateInput(value: string | Date = new Date()) {
    const parts = new Intl.DateTimeFormat("en-CA", {
        timeZone, year: "numeric", month: "2-digit", day: "2-digit",
        hour: "2-digit", minute: "2-digit", hourCycle: "h23",
    }).formatToParts(new Date(value));
    const part = (type: Intl.DateTimeFormatPartTypes) => parts.find((item) => item.type === type)?.value ?? "";
    return `${part("year")}-${part("month")}-${part("day")}T${part("hour")}:${part("minute")}`;
}

export function fromAttendanceDateInput(value: string) {
    // Hermosillo uses UTC-07:00. Do not use the device's timezone to interpret
    // the wall-clock value entered in the form.
    if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) {
        throw new Error("Selecciona una fecha y hora válida.");
    }
    const date = new Date(`${value}:00-07:00`);
    if (!Number.isFinite(date.getTime()) || toAttendanceDateInput(date) !== value) {
        throw new Error("Selecciona una fecha y hora válida.");
    }
    return date.toISOString();
}
