import { AppError } from "./errors.js";

export function normalizeMexicanPhone(input: string) {
    const digits = input.replace(/\D/g, "");
    const withoutLegacyPrefix = digits.startsWith("521") && digits.length === 13 ? `52${digits.slice(3)}` : digits;
    const normalized = withoutLegacyPrefix.startsWith("52")
        ? withoutLegacyPrefix
        : withoutLegacyPrefix.length === 10
            ? `52${withoutLegacyPrefix}`
            : withoutLegacyPrefix;

    if (!/^52\d{10}$/.test(normalized)) {
        throw new AppError(400, "INVALID_PHONE", "Ingresa un teléfono mexicano válido con 10 dígitos.");
    }

    return `+${normalized}`;
}

export function phoneLastFour(phone: string) {
    return phone.replace(/\D/g, "").slice(-4);
}