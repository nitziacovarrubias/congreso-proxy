import { z } from "zod";

const name = z.string().trim().min(2, "Escribe al menos 2 caracteres").max(80);
const optionalText = z.string().trim().max(500).optional().nullable();
const availableSemesters = [1, 3, 5, 7, 9, 11] as const;
export const badgeStyleSchema = z.enum(["PINK", "PURPLE", "BLUE", "GREEN"]);
export const adminPermissionSchema = z.enum([
    "PROFILE_READ",
    "REGISTRATIONS_READ",
    "REGISTRATIONS_WRITE",
    "PAYMENTS_WRITE",
    "ATTENDANCE_MANAGE",
    "SCANNER_USE",
    "ACTIVITIES_MANAGE",
    "FINANCIALS_VIEW",
    "SETTINGS_MANAGE",
    "BADGES_MANAGE",
    "USERS_MANAGE",
]);

export const loginSchema = z
    .object({
        identifier: z.string().trim().min(3).max(120).optional(),
        email: z.string().trim().min(3).max(120).optional(),
        password: z.string().min(1, "La contraseña es obligatoria").max(200),
    })
    .superRefine((data, ctx) => {
        if (!data.identifier && !data.email) {
            ctx.addIssue({ code: "custom", path: ["identifier"], message: "Escribe tu usuario o correo" });
        }
    })
    .transform((data) => ({ identifier: (data.identifier || data.email)!.trim(), password: data.password }));

export const protectedActionSchema = z.object({
    password: z.string().min(1).max(200),
    action: z.enum([
        "EDIT_REGISTRATION",
        "CANCEL_REGISTRATION",
        "DELETE_REGISTRATION",
        "PAYMENT_OVERRIDE",
        "RECORD_PAYMENT",
        "VOID_PAYMENT",
        "CANCEL_RESERVATION",
        "REVOKE_BADGE",
        "REGENERATE_BADGE",
        "MANAGE_USER_PERMISSIONS",
        "DELETE_ATTENDANCE_SESSION",
    ]),
    resourceId: z.string().min(1).max(100),
});

export const adminUserPermissionsSchema = z.object({
    extraPermissions: z.array(adminPermissionSchema).max(11).transform((values) => [...new Set(values)]),
});

const registrationFields = z.object({
    packageId: z.string().min(1, "Selecciona un paquete"),
    firstName: name,
    lastName: name,
    secondLastName: z.string().trim().max(80).optional().nullable(),
    email: z.string().trim().toLowerCase().email("Correo inválido").optional().nullable(),
    phone: z.string().trim().regex(/^\+[1-9]\d{7,14}$/, "Ingresa un teléfono válido con lada internacional"),
    isStudent: z.boolean(),
    academicLevel: z.enum(["HIGH_SCHOOL", "UNIVERSITY", "NOT_APPLICABLE"]),
    isITHStudent: z.boolean(),
    controlNumber: z.string().trim().max(30).optional().nullable(),
    institutionName: z.string().trim().max(150).optional().nullable(),
    career: z.string().trim().max(150).optional().nullable(),
    nss: z.string().trim().regex(/^\d{11}$/, "El NSS debe contener 11 dígitos").or(z.literal("")).optional().nullable(),
    semester: z.coerce
        .number()
        .int()
        .refine((value) => availableSemesters.includes(value as (typeof availableSemesters)[number]), "Selecciona un semestre disponible")
        .optional()
        .nullable(),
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
        website: z.string().max(0).optional(),
    })
    .superRefine((data, ctx) => {
        validateAcademicFields(data, ctx);
        if (data.isStudent && data.isITHStudent && !data.nss?.trim()) {
            ctx.addIssue({ code: "custom", path: ["nss"], message: "El NSS es obligatorio para estudiantes del ITH" });
        }
    });

const adminRegistrationFields = registrationFields.extend({
    shirtSize: z.enum(["XS", "S", "M", "L", "XL", "XXL"]).optional().nullable(),
});

export const adminRegistrationSchema = adminRegistrationFields.superRefine(validateAcademicFields);

export const registrationPatchSchema = adminRegistrationFields.partial();

export const paymentSchema = z.object({
    amount: z.coerce.number().positive("La cantidad debe ser mayor a cero").max(999999.99),
    targetStatus: z.enum(["PARTIAL", "PAID"]),
    badgeStyle: badgeStyleSchema.default("BLUE"),
    workshopId: z.string().min(1).optional().nullable(),
    visitId: z.string().min(1).optional().nullable(),
});

export const voidPaymentSchema = z.object({
    reason: z.string().trim().min(5, "Escribe el motivo de la cancelación").max(500),
});

export const cancelReservationSchema = z.object({
    reason: z.string().trim().min(5, "Escribe el motivo de la cancelación").max(500),
});

export const activitySchema = z.object({
    name: z.string().trim().min(2).max(120),
    location: z.string().trim().max(180).optional().nullable(),
    capacity: z.coerce.number().int().positive().max(10000),
    startsAt: z.string().datetime().optional().nullable(),
    endsAt: z.string().datetime().optional().nullable(),
    isActive: z.boolean().default(true),
    displayOrder: z.coerce.number().int().min(0).max(10000).default(0),
});

export const regenerateBadgeSchema = z.object({
    badgeStyle: badgeStyleSchema.optional(),
});

export const packageSettingsSchema = z.object({
    price: z.coerce.number().nonnegative("El precio no puede ser negativo").max(999999.99),
});

export const attendanceSessionSchema = z.object({
    name: z.string().trim().min(3, "Escribe un nombre para la asistencia").max(120),
    description: z.string().trim().max(500).optional().nullable(),
    type: z.enum(["EVENT", "WORKSHOP", "VISIT"]),
    activityId: z.string().min(1).optional().nullable(),
    responsibleName: z.string().trim().min(2, "Escribe el nombre de la persona responsable").max(120),
    startedAt: z.string().datetime({ offset: true, message: "Selecciona una fecha y hora válida" }).optional(),
});

export const attendanceScanSchema = z
    .object({
        qrToken: z.string().trim().min(10).max(500).optional(),
        folio: z.string().trim().regex(/^PX\d{2}-[A-F0-9]{10}$/i, "Escribe un folio con formato PX26-XXXXXXXXXX").optional(),
        registrationId: z.string().trim().min(1).max(100).optional(),
        source: z.enum(["QR_CAMERA", "MANUAL"]).default("QR_CAMERA"),
    })
    .refine((value) => [value.qrToken, value.folio, value.registrationId].filter(Boolean).length === 1, {
        message: "Escanea un QR, escribe un folio o selecciona un participante",
        path: ["qrToken"],
    })
    .refine((value) => !(value.registrationId || value.folio) || value.source === "MANUAL", {
        message: "El registro por nombre o folio debe ser manual",
        path: ["source"],
    });

export const attendanceSearchSchema = z.object({
    q: z.string().trim().max(120).default(""),
});

export const batchBadgeSchema = z.object({
    packageId: z.string().optional(),
    registrationIds: z.array(z.string()).max(500).optional(),
});

export const paginationSchema = z.object({
    page: z.coerce.number().int().positive().default(1),
    pageSize: z.coerce.number().int().min(1).max(100).default(20),
});
