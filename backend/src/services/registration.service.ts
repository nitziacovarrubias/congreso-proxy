import { Prisma, type BadgeStyle, type RegistrationSource } from "@prisma/client";
import { prisma } from "../db/prisma.js";
import { AppError } from "../utils/errors.js";
import { makeFolio, randomToken } from "../utils/crypto.js";
import { cleanOptional } from "../utils/text.js";
import { normalizeInternationalPhone } from "../utils/phone.js";
import { writeAudit } from "./audit.service.js";
import { validatePackageAcademicLevel } from "../utils/packages.js";

export type RegistrationInput = {
    packageId: string;
    firstName: string;
    lastName: string;
    secondLastName?: string | null;
    email?: string | null;
    phone: string;
    isStudent: boolean;
    academicLevel: "HIGH_SCHOOL" | "UNIVERSITY" | "NOT_APPLICABLE";
    isITHStudent: boolean;
    controlNumber?: string | null;
    institutionName?: string | null;
    career?: string | null;
    nss?: string | null;
    shirtSize?: string | null;
    semester?: number | null;
    notes?: string | null;
    privacyConsent?: boolean;
};

export async function getActiveEvent() {
    const event = await prisma.event.findFirst({
        where: { isActive: true },
        orderBy: { startDate: "asc" },
        include: { packages: { where: { isActive: true }, orderBy: { displayOrder: "asc" } } },
    });
    if (!event) throw new AppError(503, "NO_ACTIVE_EVENT", "No hay una edición activa del congreso.");
    return event;
}

export async function findDuplicateRegistrations(input: {
    eventId: string;
    email?: string | null;
    phone: string;
    controlNumber?: string | null;
}) {
    const conditions: Prisma.RegistrationWhereInput[] = [{ phone: input.phone }];
    if (input.email) conditions.push({ email: input.email });
    if (input.controlNumber) conditions.push({ controlNumber: input.controlNumber });

    return prisma.registration.findMany({
        where: { eventId: input.eventId, deletedAt: null, OR: conditions },
        select: { id: true, folio: true, email: true, phone: true, controlNumber: true, status: true },
        take: 10,
    });
}

export async function createRegistration(input: {
    data: RegistrationInput;
    source: RegistrationSource;
    submissionKey?: string;
    browserTokenHash?: string;
    adminId?: string;
    ipAddress?: string;
    allowDuplicate?: boolean;
}) {
    const event = await getActiveEvent();
    if (input.source === "PUBLIC_FORM" && !event.registrationOpen) {
        throw new AppError(403, "REGISTRATION_CLOSED", "El registro público está cerrado.");
    }

    if (input.submissionKey) {
        const existing = await prisma.registration.findUnique({
            where: { submissionKey: input.submissionKey },
            include: { event: true, package: true },
        });
        if (existing) {
            if (existing.browserTokenHash && input.browserTokenHash && existing.browserTokenHash !== input.browserTokenHash) {
                throw new AppError(409, "REGISTRATION_TOKEN_MISMATCH", "No fue posible recuperar la solicitud enviada anteriormente.");
            }
            if (!existing.browserTokenHash && input.browserTokenHash) {
                const updated = await prisma.registration.update({
                    where: { id: existing.id },
                    data: { browserTokenHash: input.browserTokenHash },
                    include: { event: true, package: true },
                });
                return { registration: updated, idempotent: true, duplicates: [] };
            }
            return { registration: existing, idempotent: true, duplicates: [] };
        }
    }

    const selectedPackage = event.packages.find((item) => item.id === input.data.packageId);
    if (!selectedPackage) throw new AppError(400, "INVALID_PACKAGE", "El paquete seleccionado no está disponible.");
    validatePackageAcademicLevel(selectedPackage.slug, input.data);
    if (input.source === "PUBLIC_FORM" && input.data.isStudent && input.data.isITHStudent && !/^\d{11}$/.test(input.data.nss?.trim() ?? "")) {
        throw new AppError(400, "NSS_REQUIRED", "El NSS debe contener 11 dígitos para estudiantes del ITH.");
    }

    const phone = normalizeInternationalPhone(input.data.phone);
    const email = input.data.email?.trim().toLowerCase() || null;
    const controlNumber = cleanOptional(input.data.controlNumber) ?? null;
    const duplicates = await findDuplicateRegistrations({ eventId: event.id, email, phone, controlNumber });

    if (duplicates.length && !input.allowDuplicate) {
        const fields = {
            email: duplicates.some((item) => email && item.email === email),
            phone: duplicates.some((item) => item.phone === phone),
            controlNumber: duplicates.some((item) => controlNumber && item.controlNumber === controlNumber),
        };
        throw new AppError(409, "POSSIBLE_DUPLICATE", "Ya existe una solicitud con datos similares.", { fields });
    }

    const registration = await prisma.$transaction(async (tx) => {
        const created = await tx.registration.create({
            data: {
                folio: makeFolio(event.edition),
                eventId: event.id,
                packageId: selectedPackage.id,
                firstName: input.data.firstName.trim(),
                lastName: input.data.lastName.trim(),
                secondLastName: cleanOptional(input.data.secondLastName) ?? null,
                email,
                phone,
                isStudent: input.data.isStudent,
                academicLevel: input.data.isStudent ? input.data.academicLevel : "NOT_APPLICABLE",
                isITHStudent: input.data.isStudent && input.data.academicLevel === "UNIVERSITY" && input.data.isITHStudent,
                controlNumber: input.data.isITHStudent ? controlNumber : null,
                institutionName: input.data.isStudent && !input.data.isITHStudent ? cleanOptional(input.data.institutionName) ?? null : null,
                career: input.data.isITHStudent ? cleanOptional(input.data.career) ?? "Ingeniería en Sistemas Computacionales" : null,
                nss: input.data.isITHStudent ? cleanOptional(input.data.nss) ?? null : null,
                shirtSize: input.source === "ADMIN" ? input.data.shirtSize ?? null : null,
                semester: input.data.isITHStudent ? input.data.semester ?? null : null,
                status: input.source === "PUBLIC_FORM" ? "PENDING_CONTACT" : "PAYMENT_PENDING",
                source: input.source,
                packageNameSnapshot: selectedPackage.name,
                packagePriceSnapshot: selectedPackage.price,
                privacyConsent: input.data.privacyConsent ?? input.source === "ADMIN",
                notes: cleanOptional(input.data.notes) ?? null,
                submissionKey: input.submissionKey ?? null,
                browserTokenHash: input.browserTokenHash ?? null,
            },
            include: { event: true, package: true },
        });

        await writeAudit(tx, {
            adminId: input.adminId,
            action: input.source === "PUBLIC_FORM" ? "PUBLIC_REGISTRATION_CREATED" : "ADMIN_REGISTRATION_CREATED",
            entityType: "Registration",
            entityId: created.id,
            metadata: { folio: created.folio, package: created.packageNameSnapshot, duplicateWarning: duplicates.length > 0 },
            ipAddress: input.ipAddress,
        });

        return created;
    });

    return { registration, idempotent: false, duplicates };
}

export async function ensureBadge(tx: Prisma.TransactionClient, registrationId: string, style: BadgeStyle = "BLUE") {
    const current = await tx.badge.findUnique({ where: { registrationId } });
    if (current) {
        if (current.status === "ACTIVE" && current.style === style) return current;
        if (current.status === "ACTIVE") {
            return tx.badge.update({
                where: { id: current.id },
                data: { style, generatedAt: new Date() },
            });
        }
        return tx.badge.update({
            where: { id: current.id },
            data: { status: "ACTIVE", style, qrToken: randomToken(), generatedAt: new Date() },
        });
    }
    return tx.badge.create({ data: { registrationId, style, qrToken: randomToken() } });
}
