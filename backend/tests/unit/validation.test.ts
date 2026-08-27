import { describe, expect, it } from "vitest";
import { publicRegistrationSchema } from "../../src/validators/schemas.js";
import { normalizeInternationalPhone } from "../../src/utils/phone.js";
import { randomToken } from "../../src/utils/crypto.js";

const valid = {
    packageId: "pkg-1",
    firstName: "Nitzia",
    lastName: "Covarrubias",
    secondLastName: null,
    email: "nitzia@example.com",
    phone: "+526621234567",
    isStudent: true,
    academicLevel: "UNIVERSITY" as const,
    isITHStudent: true,
    controlNumber: "23330494",
    institutionName: null,
    career: "Ingeniería en Sistemas Computacionales",
    semester: 5,
    privacyConsent: true as const,
    website: "",
};

describe("validación pública", () => {
    it("acepta un registro universitario ITH válido", () => {
        expect(publicRegistrationSchema.parse(valid).controlNumber).toBe("23330494");
    });

    it("exige número de control, carrera y semestre para ITH", () => {
        const result = publicRegistrationSchema.safeParse({ ...valid, controlNumber: "", career: "", semester: null });
        expect(result.success).toBe(false);
        if (!result.success) expect(result.error.issues.map((issue) => issue.path[0])).toEqual(expect.arrayContaining(["controlNumber", "career", "semester"]));
    });

    it("exige institución para estudiantes externos", () => {
        const result = publicRegistrationSchema.safeParse({ ...valid, isITHStudent: false, controlNumber: null, career: null, semester: null, institutionName: "" });
        expect(result.success).toBe(false);
    });

    it("oculta correctamente la información académica cuando no es estudiante", () => {
        const result = publicRegistrationSchema.safeParse({ ...valid, isStudent: false, academicLevel: "NOT_APPLICABLE", isITHStudent: false, controlNumber: null, career: null, semester: null, institutionName: null });
        expect(result.success).toBe(true);
    });

    it("rechaza el honeypot y consentimientos ausentes", () => {
        expect(publicRegistrationSchema.safeParse({ ...valid, website: "spam.example", privacyConsent: false }).success).toBe(false);
    });
});

describe("normalización y tokens", () => {
    it("normaliza teléfonos internacionales a E.164", () => {
        expect(normalizeInternationalPhone("662 123 4567")).toBe("+526621234567");
        expect(normalizeInternationalPhone("+52 (662) 123-4567")).toBe("+526621234567");
        expect(normalizeInternationalPhone("+1 (520) 555-0123")).toBe("+15205550123");
    });

    it("rechaza teléfonos inválidos", () => {
        expect(() => normalizeInternationalPhone("123")).toThrow();
    });

    it("genera tokens aleatorios sin información personal", () => {
        const first = randomToken();
        const second = randomToken();
        expect(first).not.toBe(second);
        expect(first).not.toContain("Nitzia");
        expect(first.length).toBeGreaterThan(30);
    });
});
