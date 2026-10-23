import { describe, expect, it } from "vitest";
import { adminRegistrationSchema, attendanceScanSchema, attendanceSearchSchema, attendanceSessionSchema, protectedActionSchema, publicRegistrationSchema, registrationPatchSchema } from "../../src/validators/schemas.js";
import { validatePackageAcademicLevel } from "../../src/utils/packages.js";
import { normalizeInternationalPhone } from "../../src/utils/phone.js";
import { randomToken } from "../../src/utils/crypto.js";
import { effectivePermissions } from "../../src/auth/permissions.js";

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
    nss: "01234567890",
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

describe("permisos adicionales", () => {
    it("suma permisos individuales sin retirar los heredados del rol", () => {
        const result = effectivePermissions("PAYMENT_OPERATOR", ["BADGES_MANAGE", "ATTENDANCE_MANAGE", "SCANNER_USE"]);
        expect(result).toEqual(expect.arrayContaining([
            "PROFILE_READ",
            "REGISTRATIONS_READ",
            "REGISTRATIONS_WRITE",
            "PAYMENTS_WRITE",
            "BADGES_MANAGE",
            "ATTENDANCE_MANAGE",
            "SCANNER_USE",
        ]));
        expect(new Set(result).size).toBe(result.length);
    });

    it("mantiene USERS_MANAGE como permiso base del administrador general", () => {
        expect(effectivePermissions("SUPER_ADMIN")).toContain("USERS_MANAGE");
        expect(effectivePermissions("PAYMENT_OPERATOR")).not.toContain("USERS_MANAGE");
    });
});

describe("nuevos campos compatibles con registros existentes", () => {
    it("exige NSS solo en nuevos registros públicos del ITH", () => {
        expect(publicRegistrationSchema.safeParse({ ...valid, nss: null }).success).toBe(false);
        expect(adminRegistrationSchema.safeParse({ ...valid, nss: null }).success).toBe(true);
        expect(registrationPatchSchema.safeParse({ shirtSize: "XL" }).success).toBe(true);
    });
    it("conserva ceros iniciales y rechaza NSS de longitud incorrecta", () => {
        expect(publicRegistrationSchema.parse(valid).nss).toBe("01234567890");
        expect(publicRegistrationSchema.safeParse({ ...valid, nss: "123" }).success).toBe(false);
        expect(adminRegistrationSchema.safeParse({ ...valid, nss: "1234567890x" }).success).toBe(false);
    });
    it("no exige NSS para estudiantes externos", () => {
        expect(publicRegistrationSchema.safeParse({ ...valid, isITHStudent: false, nss: null, institutionName: "Universidad de Sonora" }).success).toBe(true);
    });
    it("permite seis tallas o ausencia de talla", () => {
        for (const shirtSize of ["XS", "S", "M", "L", "XL", "XXL", null]) {
            expect(registrationPatchSchema.safeParse({ shirtSize }).success).toBe(true);
        }
        expect(registrationPatchSchema.safeParse({ shirtSize: "XXXL" }).success).toBe(false);
    });
    it("reserva BYTE y KILOBYTE para preparatoria", () => {
        expect(() => validatePackageAcademicLevel("byte", valid)).toThrow();
        expect(() => validatePackageAcademicLevel("kilobyte", { ...valid, academicLevel: "HIGH_SCHOOL", isITHStudent: false })).not.toThrow();
        expect(() => validatePackageAcademicLevel("megabyte", { ...valid, academicLevel: "HIGH_SCHOOL", isITHStudent: false })).toThrow();
    });
});

describe("gestión segura y búsqueda de asistencias", () => {
    it("acepta QR, folio o participante y exige exactamente un identificador", () => {
        expect(attendanceScanSchema.safeParse({ qrToken: "valid-qr-token" }).success).toBe(true);
        expect(attendanceScanSchema.safeParse({ folio: "PX26-123456ABCD", source: "MANUAL" }).success).toBe(true);
        expect(attendanceScanSchema.safeParse({ registrationId: "participant-id", source: "MANUAL" }).success).toBe(true);
        expect(attendanceScanSchema.safeParse({ source: "MANUAL" }).success).toBe(false);
        expect(attendanceScanSchema.safeParse({ folio: "PX26-123456ABCD", registrationId: "participant-id", source: "MANUAL" }).success).toBe(false);
        expect(attendanceScanSchema.safeParse({ qrToken: "valid-qr-token", registrationId: "participant-id" }).success).toBe(false);
    });
    it("no permite disfrazar un registro manual como lectura QR", () => {
        expect(attendanceScanSchema.safeParse({ registrationId: "participant-id", source: "QR_CAMERA" }).success).toBe(false);
        expect(attendanceScanSchema.safeParse({ folio: "PX26-123456ABCD" }).success).toBe(false);
    });
    it("limita consultas y valida los datos de la sesión", () => {
        expect(attendanceSearchSchema.parse({ q: "  Ana María  " }).q).toBe("Ana María");
        expect(attendanceSearchSchema.safeParse({ q: "x".repeat(121) }).success).toBe(false);
        expect(attendanceSessionSchema.safeParse({ name: "Entrada", type: "EVENT", responsibleName: "Staff" }).success).toBe(true);
        expect(attendanceSessionSchema.safeParse({ name: " ", type: "EVENT", responsibleName: " " }).success).toBe(false);
    });
    it("admite la autorización de eliminación vinculada a una asistencia", () => {
        expect(protectedActionSchema.safeParse({ action: "DELETE_ATTENDANCE_SESSION", password: "test-password", resourceId: "session-id" }).success).toBe(true);
    });
});
