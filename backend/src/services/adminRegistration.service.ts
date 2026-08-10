import {
    Prisma,
    type AcademicLevel,
    type PaymentMethod,
    type PaymentStatus,
    type ProtectedAction,
    type RegistrationStatus,
} from "@prisma/client";
import { prisma } from "../db/prisma.js";
import { AppError } from "../utils/errors.js";
import { cleanOptional } from "../utils/text.js";
import { normalizeMexicanPhone } from "../utils/phone.js";
import { consumeProtectedAction } from "./actionAuthorization.service.js";
import { writeAudit } from "./audit.service.js";
import { ensureBadge } from "./registration.service.js";

export async function listRegistrations(query: {
    page: number;
    pageSize: number;
    q?: string;
    status?: RegistrationStatus;
    packageId?: string;
    paymentStatus?: PaymentStatus;
    institution?: string;
    sort?: string;
    direction?: "asc" | "desc";
}) {
    const where: Prisma.RegistrationWhereInput = {
        deletedAt: null,
        ...(query.status ? { status: query.status } : {}),
        ...(query.packageId ? { packageId: query.packageId } : {}),
        ...(query.paymentStatus ? { payments: { some: { status: query.paymentStatus } } } : {}),
        ...(query.institution ? { institutionName: { contains: query.institution, mode: "insensitive" } } : {}),
    };
    if (query.q?.trim()) {
        const q = query.q.trim();
        where.OR = [
            { firstName: { contains: q, mode: "insensitive" } },
            { lastName: { contains: q, mode: "insensitive" } },
            { secondLastName: { contains: q, mode: "insensitive" } },
            { email: { contains: q, mode: "insensitive" } },
            { phone: { contains: q } },
            { controlNumber: { contains: q, mode: "insensitive" } },
            { folio: { contains: q, mode: "insensitive" } },
        ];
    }

    const allowedSort = new Set(["createdAt", "firstName", "lastName", "status", "folio"]);
    const sort = allowedSort.has(query.sort ?? "") ? query.sort! : "createdAt";
    const direction = query.direction === "asc" ? "asc" : "desc";
    const [total, items] = await prisma.$transaction([
        prisma.registration.count({ where }),
        prisma.registration.findMany({
            where,
            skip: (query.page - 1) * query.pageSize,
            take: query.pageSize,
            orderBy: { [sort]: direction },
            include: {
                package: { select: { id: true, name: true, slug: true, color: true } },
                badge: { select: { id: true, status: true, generatedAt: true } },
                payments: { orderBy: { createdAt: "desc" }, take: 1 },
                _count: { select: { attendanceRecords: true } },
            },
        }),
    ]);
    return { items, pagination: { page: query.page, pageSize: query.pageSize, total, totalPages: Math.ceil(total / query.pageSize) } };
}

export async function registrationDetail(id: string) {
    const registration = await prisma.registration.findFirst({
        where: { id, deletedAt: null },
        include: {
            event: true,
            package: true,
            payments: { orderBy: { createdAt: "desc" } },
            badge: { select: { id: true, status: true, generatedAt: true, updatedAt: true } },
            attendanceRecords: {
                orderBy: { scannedAt: "desc" },
                include: { attendanceSession: { select: { id: true, name: true, startedAt: true, endedAt: true, status: true } } },
            },
            whatsappDeliveries: { orderBy: { attemptedAt: "desc" }, take: 10 },
        },
    });
    if (!registration) throw new AppError(404, "REGISTRATION_NOT_FOUND", "No se encontró el registro.");
    const audit = await prisma.auditLog.findMany({
        where: { entityType: "Registration", entityId: id },
        orderBy: { createdAt: "desc" },
        take: 30,
        select: { id: true, action: true, metadata: true, createdAt: true, admin: { select: { email: true } } },
    });
    return { ...registration, audit };
}

export async function updateRegistration(input: {
    id: string;
    data: Record<string, unknown>;
    adminId: string;
    authorization?: string;
    ipAddress?: string;
}) {
    await consumeProtectedAction({
        token: input.authorization,
        adminId: input.adminId,
        action: "EDIT_REGISTRATION",
        resourceId: input.id,
    });
    const current = await registrationDetail(input.id);
    const packageId = typeof input.data.packageId === "string" ? input.data.packageId : current.packageId;
    const selectedPackage = packageId !== current.packageId
        ? await prisma.package.findFirst({ where: { id: packageId, eventId: current.eventId, isActive: true } })
        : current.package;
    if (!selectedPackage) throw new AppError(400, "INVALID_PACKAGE", "El paquete seleccionado no está disponible.");

    const isStudent = typeof input.data.isStudent === "boolean" ? input.data.isStudent : current.isStudent;
    const academicLevel = isStudent
        ? (typeof input.data.academicLevel === "string" ? input.data.academicLevel : current.academicLevel)
        : "NOT_APPLICABLE";
    const isITHStudent = isStudent && academicLevel === "UNIVERSITY"
        ? (typeof input.data.isITHStudent === "boolean" ? input.data.isITHStudent : current.isITHStudent)
        : false;
    const controlNumber = isITHStudent
        ? cleanOptional(input.data.controlNumber ?? current.controlNumber) ?? null
        : null;
    const institutionName = isStudent && !isITHStudent
        ? cleanOptional(input.data.institutionName ?? current.institutionName) ?? null
        : null;
    if (isITHStudent && !controlNumber) throw new AppError(400, "CONTROL_NUMBER_REQUIRED", "El número de control es obligatorio para estudiantes del ITH.");
    if (isStudent && !isITHStudent && !institutionName) throw new AppError(400, "INSTITUTION_REQUIRED", "La institución es obligatoria.");

    const data: Prisma.RegistrationUpdateInput = {
        package: { connect: { id: selectedPackage.id } },
        packageNameSnapshot: selectedPackage.name,
        packagePriceSnapshot: selectedPackage.price,
        ...(typeof input.data.firstName === "string" ? { firstName: input.data.firstName.trim() } : {}),
        ...(typeof input.data.lastName === "string" ? { lastName: input.data.lastName.trim() } : {}),
        ...(Object.hasOwn(input.data, "secondLastName") ? { secondLastName: cleanOptional(input.data.secondLastName) ?? null } : {}),
        ...(Object.hasOwn(input.data, "email") ? { email: cleanOptional(input.data.email)?.toLowerCase() ?? null } : {}),
        ...(typeof input.data.phone === "string" ? { phone: normalizeMexicanPhone(input.data.phone) } : {}),
        isStudent,
        academicLevel: academicLevel as AcademicLevel,
        isITHStudent,
        controlNumber,
        institutionName,
        career: isITHStudent ? cleanOptional(input.data.career ?? current.career) ?? "Ingeniería en Sistemas Computacionales" : null,
        semester: isITHStudent ? Number(input.data.semester ?? current.semester) || null : null,
        ...(Object.hasOwn(input.data, "notes") ? { notes: cleanOptional(input.data.notes) ?? null } : {}),
    };

    return prisma.$transaction(async (tx) => {
        const updated = await tx.registration.update({ where: { id: input.id }, data });
        await writeAudit(tx, {
            adminId: input.adminId,
            action: "REGISTRATION_EDITED",
            entityType: "Registration",
            entityId: input.id,
            metadata: { changedFields: Object.keys(input.data) },
            ipAddress: input.ipAddress,
        });
        return updated;
    });
}

export async function recordPayment(input: {
    registrationId: string;
    data: {
        amount: number;
        currency: string;
        method: PaymentMethod;
        status: PaymentStatus;
        reference?: string | null;
        notes?: string | null;
    };
    adminId: string;
    authorization?: string;
    ipAddress?: string;
}) {
    const registration = await prisma.registration.findFirst({ where: { id: input.registrationId, deletedAt: null } });
    if (!registration) throw new AppError(404, "REGISTRATION_NOT_FOUND", "No se encontró el registro.");
    const confirmedPayment = await prisma.payment.findFirst({ where: { registrationId: input.registrationId, status: "CONFIRMED" } });
    if (confirmedPayment) {
        await consumeProtectedAction({
            token: input.authorization,
            adminId: input.adminId,
            action: "PAYMENT_OVERRIDE",
            resourceId: input.registrationId,
        });
    }

    return prisma.$transaction(async (tx) => {
        const payment = await tx.payment.create({
            data: {
                registrationId: input.registrationId,
                amount: new Prisma.Decimal(input.data.amount),
                currency: input.data.currency.toUpperCase(),
                method: input.data.method,
                status: input.data.status,
                reference: cleanOptional(input.data.reference) ?? null,
                notes: cleanOptional(input.data.notes) ?? null,
                confirmedByAdminId: input.data.status === "CONFIRMED" ? input.adminId : null,
                confirmedAt: input.data.status === "CONFIRMED" ? new Date() : null,
            },
        });
        const registrationStatus = input.data.status === "CONFIRMED" ? "PAYMENT_REVIEW" : "PAYMENT_PENDING";
        await tx.registration.update({ where: { id: input.registrationId }, data: { status: registrationStatus } });
        await writeAudit(tx, {
            adminId: input.adminId,
            action: input.data.status === "CONFIRMED" ? "PAYMENT_CONFIRMED" : "PAYMENT_RECORDED",
            entityType: "Registration",
            entityId: input.registrationId,
            metadata: { paymentId: payment.id, amount: String(payment.amount), method: payment.method, status: payment.status },
            ipAddress: input.ipAddress,
        });
        return payment;
    });
}

export async function confirmRegistration(input: { id: string; adminId: string; ipAddress?: string }) {
    return prisma.$transaction(async (tx) => {
        const registration = await tx.registration.findFirst({ where: { id: input.id, deletedAt: null } });
        if (!registration) throw new AppError(404, "REGISTRATION_NOT_FOUND", "No se encontró el registro.");
        const payment = await tx.payment.findFirst({ where: { registrationId: input.id, status: "CONFIRMED" } });
        if (!payment) throw new AppError(409, "PAYMENT_NOT_CONFIRMED", "Confirma un pago antes de confirmar al participante.");
        const updated = await tx.registration.update({
            where: { id: input.id },
            data: { status: "CONFIRMED", confirmedAt: registration.confirmedAt ?? new Date() },
        });
        const badge = await ensureBadge(tx, input.id);
        await writeAudit(tx, {
            adminId: input.adminId,
            action: "REGISTRATION_CONFIRMED",
            entityType: "Registration",
            entityId: input.id,
            metadata: { badgeId: badge.id },
            ipAddress: input.ipAddress,
        });
        return { registration: updated, badge: { id: badge.id, status: badge.status, generatedAt: badge.generatedAt } };
    });
}

export async function cancelOrDeleteRegistration(input: {
    id: string;
    adminId: string;
    authorization?: string;
    action: Extract<ProtectedAction, "CANCEL_REGISTRATION" | "DELETE_REGISTRATION">;
    ipAddress?: string;
}) {
    await consumeProtectedAction({ token: input.authorization, adminId: input.adminId, action: input.action, resourceId: input.id });
    return prisma.$transaction(async (tx) => {
        const registration = await tx.registration.findFirst({ where: { id: input.id, deletedAt: null } });
        if (!registration) throw new AppError(404, "REGISTRATION_NOT_FOUND", "No se encontró el registro.");
        const updated = await tx.registration.update({
            where: { id: input.id },
            data: {
                status: "CANCELLED",
                ...(input.action === "DELETE_REGISTRATION" ? { deletedAt: new Date() } : {}),
            },
        });
        await tx.badge.updateMany({ where: { registrationId: input.id }, data: { status: "REVOKED" } });
        await writeAudit(tx, {
            adminId: input.adminId,
            action: input.action === "DELETE_REGISTRATION" ? "REGISTRATION_SOFT_DELETED" : "REGISTRATION_CANCELLED",
            entityType: "Registration",
            entityId: input.id,
            ipAddress: input.ipAddress,
        });
        return updated;
    });
}