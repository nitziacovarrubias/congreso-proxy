import { z } from "zod";

const name = z.string().trim().min(2, "Escribe al menos 2 caracteres").max(80);
const optionalText = z.string().trim().max(500).optional().nullable();

export const loginSchema = z.object({
    email: z.string().trim().toLowerCase().email("Correo inválido"),
    password: z.string().min(1, "La contraseña es obligatoria").max(200),
});

export const protectedActionSchema = z.object({
    pin: z.string().min(4).max(12),
    action: z.enum([
        "EDIT_REGISTRATION",
        "CANCEL_REGISTRATION",
        "DELETE_REGISTRATION",
        "PAYMENT_OVERRIDE",
        "REVOKE_BADGE",
        "REGENERATE_BADGE",
    ]),
    resourceId: z.string().min(1).max(100),
});

const registrationFields = z.object({
    packageId: z.string().min(1, "Selecciona un paquete"),
    firstName: name,
    lastName: name,
    secondLastName: z.string().trim().max(80).optional().nullable(),
    email: z.string().trim().toLowerCase().email("Correo inválido").optional().nullable(),
    phone: z.string().trim().min(10, "Teléfono inválido").max(30),
    isStudent: z.boolean(),
    academicLevel: z.enum(["HIGH_SCHOOL", "UNIVERSITY", "NOT_APPLICABLE"]),
    isITHStudent: z.boolean(),
    controlNumber: z.string().trim().max(30).optional().nullable(),
    institutionName: z.string().trim().max(150).optional().nullable(),
    career: z.string().trim().max(150).optional().nullable(),
    semester: z.coerce.number().int().min(1).max(20).optional().nullable(),
    notes: optionalText,
});

function validateAcademicFields(data: z.infer<typeof registrationFields>, ctx: z.RefinementCtx) {
    if (!data.isStudent) {
        if (data.academicLevel !== "NOT_APPLICABLE") {
            ctx.addIssue({ code: "custom", path: ["academicLevel"], message: "El nivel debe ser no aplicable" });
        }
        if (data.isITHStudent) {
            ctx.addIssue({ code: "custom", path: ["isITHStudent"], message: "Solo estudiantes universitarios pueden pertenecer al ITH" });
        }
        return;
    }

    if (data.academicLevel === "NOT_APPLICABLE") {
        ctx.addIssue({ code: "custom", path: ["academicLevel"], message: "Selecciona preparatoria o universidad" });
    }

    if (data.isITHStudent) {
        if (data.academicLevel !== "UNIVERSITY") {
            ctx.addIssue({ code: "custom", path: ["isITHStudent"], message: "La opción ITH corresponde al nivel universidad" });
        }
        if (!data.controlNumber?.trim()) {
            ctx.addIssue({ code: "custom", path: ["controlNumber"], message: "El número de control es obligatorio" });
        }
        if (!data.career?.trim()) {
            ctx.addIssue({ code: "custom", path: ["career"], message: "La carrera es obligatoria" });
        }
        if (!data.semester) {
            ctx.addIssue({ code: "custom", path: ["semester"], message: "El semestre es obligatorio" });
        }
    } else if (!data.institutionName?.trim()) {
        ctx.addIssue({ code: "custom", path: ["institutionName"], message: "La institución es obligatoria" });
    }
}

export const publicRegistrationSchema = registrationFields
    .extend({
        email: z.string().trim().toLowerCase().email("Correo inválido"),
        privacyConsent: z.literal(true, { error: "Debes aceptar el aviso de privacidad" }),
        whatsappConsent: z.literal(true, { error: "Autoriza el contacto por WhatsApp para continuar" }),
        website: z.string().max(0).optional(),
    })
    .superRefine(validateAcademicFields);

export const adminRegistrationSchema = registrationFields
    .extend({
        payment: z
            .object({
                amount: z.coerce.number().nonnegative(),
                currency: z.string().trim().length(3).default("MXN"),
                method: z.enum(["CASH", "BANK_TRANSFER", "OTHER"]),
                status: z.enum(["PENDING", "REPORTED", "CONFIRMED", "REJECTED", "REFUNDED"]),
                reference: z.string().trim().max(120).optional().nullable(),
                notes: optionalText,
            })
            .optional(),
    })
    .superRefine(validateAcademicFields);

export const registrationPatchSchema = registrationFields.partial();

export const paymentSchema = z.object({
    amount: z.coerce.number().nonnegative(),
    currency: z.string().trim().length(3).default("MXN"),
    method: z.enum(["CASH", "BANK_TRANSFER", "OTHER"]),
    status: z.enum(["PENDING", "REPORTED", "CONFIRMED", "REJECTED", "REFUNDED"]),
    reference: z.string().trim().max(120).optional().nullable(),
    notes: optionalText,
});

export const attendanceSessionSchema = z.object({
    name: z.string().trim().min(3, "Escribe un nombre para la asistencia").max(120),
    description: z.string().trim().max(500).optional().nullable(),
});

export const attendanceScanSchema = z
    .object({
        qrToken: z.string().trim().min(10).max(500).optional(),
        folio: z.string().trim().min(4).max(40).optional(),
        source: z.enum(["QR_CAMERA", "MANUAL"]).default("QR_CAMERA"),
    })
    .refine((value) => Boolean(value.qrToken || value.folio), {
        message: "Escanea un QR o escribe un folio",
        path: ["qrToken"],
    });

export const batchBadgeSchema = z.object({
    packageId: z.string().optional(),
    registrationIds: z.array(z.string()).max(500).optional(),
});

export const paginationSchema = z.object({
    page: z.coerce.number().int().positive().default(1),
    pageSize: z.coerce.number().int().min(1).max(100).default(20),
});