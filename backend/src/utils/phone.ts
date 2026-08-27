import { AppError } from "./errors.js";

export function normalizeInternationalPhone(input: string) {
    const trimmed = input.trim();
    const digits = trimmed.replace(/\D/g, "");

    // Compatibilidad con números nacionales capturados antes del selector de país.
    const withCountryCode = trimmed.startsWith("+")
        ? digits
        : digits.length === 10
            ? `52${digits}`
            : digits;

    // El prefijo 521 fue utilizado anteriormente para celulares mexicanos.
    const normalized = withCountryCode.startsWith("521") && withCountryCode.length === 13
        ? `52${withCountryCode.slice(3)}`
        : withCountryCode;

    if (!/^[1-9]\d{7,14}$/.test(normalized)) {
        throw new AppError(
            400,
            "INVALID_PHONE",
            "Ingresa un teléfono válido con lada internacional.",
        );
    }

    return `+${normalized}`;
}

export function phoneLastFour(phone: string) {
    return phone.replace(/\D/g, "").slice(-4);
}
