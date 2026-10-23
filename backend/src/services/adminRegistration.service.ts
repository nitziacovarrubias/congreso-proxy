import { type BadgeStyle, Prisma, type AcademicLevel, type ProtectedAction, type RegistrationStatus } from "@prisma/client";
import { prisma } from "../db/prisma.js";
import { AppError } from "../utils/errors.js";
import { cleanOptional } from "../utils/text.js";
import { normalizeInternationalPhone } from "../utils/phone.js";
import { consumeProtectedAction } from "./actionAuthorization.service.js";
import { packageEntitlements, validateAssignments, validateHighSchoolWorkshopCapacity } from "./activity.service.js";
import { isHighSchoolPackage, validatePackageAcademicLevel } from "../utils/packages.js";
import { writeAudit } from "./audit.service.js";
import { ensureBadge, getActiveEvent } from "./registration.service.js";

const registrationInclude = {
  package: { select: { id: true, name: true, slug: true, color: true, price: true } },
  paymentOwner: { select: { id: true, username: true, email: true, fullName: true, phone: true } },
  workshop: true,
  visit: true,
  badge: { select: { id: true, status: true, style: true, generatedAt: true, updatedAt: true } },
  payments: { orderBy: { createdAt: "desc" as const }, include: {
    confirmedByAdmin: { select: { id: true, username: true, email: true, fullName: true } },
    voidedByAdmin: { select: { id: true, username: true, email: true, fullName: true } },
  } },
  _count: { select: { attendanceRecords: { where: { attendanceSession: { deletedAt: null } } } } },
} satisfies Prisma.RegistrationInclude;

function calculateFinancialStatus(amount: Prisma.Decimal, price: Prisma.Decimal) {
  if (amount.greaterThanOrEqualTo(price)) return "PAID" as const;
  if (amount.greaterThan(0)) return "PARTIAL" as const;
  return "UNPAID" as const;
}

export async function listRegistrations(query: {
  page: number; pageSize: number; q?: string; status?: RegistrationStatus; packageId?: string;
  financialStatus?: "UNPAID" | "PARTIAL" | "PAID"; paid?: boolean; institution?: string;
  sort?: string; direction?: "asc" | "desc";
}) {
  const where: Prisma.RegistrationWhereInput = {
    deletedAt: null,
    ...(query.status ? { status: query.status } : {}),
    ...(query.packageId ? { packageId: query.packageId } : {}),
    ...(query.financialStatus ? { financialStatus: query.financialStatus } : {}),
    ...(query.paid === true ? { financialStatus: "PAID" } : {}),
    ...(query.paid === false ? { financialStatus: { not: "PAID" } } : {}),
    ...(query.institution ? { institutionName: { contains: query.institution, mode: "insensitive" } } : {}),
  };
  if (query.q?.trim()) {
    where.AND = query.q.trim().split(/\s+/).filter(Boolean).map((q) => ({ OR: [
      { firstName: { contains: q, mode: "insensitive" } }, { lastName: { contains: q, mode: "insensitive" } },
      { secondLastName: { contains: q, mode: "insensitive" } }, { email: { contains: q, mode: "insensitive" } },
      { phone: { contains: q } }, { controlNumber: { contains: q, mode: "insensitive" } }, { folio: { contains: q, mode: "insensitive" } },
    ] }));
  }
  const allowedSort = new Set(["createdAt", "firstName", "lastName", "status", "folio", "financialStatus", "amountPaid"]);
  const sort = allowedSort.has(query.sort ?? "") ? query.sort! : "createdAt";
  const direction = query.direction === "asc" ? "asc" : "desc";
  const [total, items] = await prisma.$transaction([
    prisma.registration.count({ where }),
    prisma.registration.findMany({ where, skip: (query.page - 1) * query.pageSize, take: query.pageSize, orderBy: { [sort]: direction }, include: registrationInclude }),
  ]);
  return { items, pagination: { page: query.page, pageSize: query.pageSize, total, totalPages: Math.ceil(total / query.pageSize) } };
}

export async function packageRegistrationSummary() {
  const event = await getActiveEvent();
  return Promise.all(event.packages.map(async (pkg) => {
    const baseWhere = { eventId: event.id, packageId: pkg.id, deletedAt: null };
    const [registered, partial, paid] = await prisma.$transaction([
      prisma.registration.count({ where: baseWhere }),
      prisma.registration.count({ where: { ...baseWhere, financialStatus: "PARTIAL" } }),
      prisma.registration.count({ where: { ...baseWhere, financialStatus: "PAID" } }),
    ]);
    return { packageId: pkg.id, name: pkg.name, slug: pkg.slug, color: pkg.color, registered, partial, paid };
  }));
}

export async function registrationDetail(id: string) {
  const registration = await prisma.registration.findFirst({
    where: { id, deletedAt: null },
    include: { ...registrationInclude, event: true, attendanceRecords: { where: { attendanceSession: { deletedAt: null } }, orderBy: { scannedAt: "desc" }, include: { attendanceSession: { include: { activity: true } } } } },
  });
  if (!registration) throw new AppError(404, "REGISTRATION_NOT_FOUND", "No se encontró el registro.");
  const audit = await prisma.auditLog.findMany({
    where: { entityType: "Registration", entityId: id }, orderBy: { createdAt: "desc" }, take: 50,
    select: { id: true, action: true, metadata: true, createdAt: true, admin: { select: { username: true, email: true, fullName: true } } },
  });
  return { ...registration, audit };
}

function assignmentsForPackage(input: {
  currentPackageSlug: string; nextPackageSlug: string; currentWorkshopId: string | null; currentVisitId: string | null; data: Record<string, unknown>;
}) {
  const entitlement = packageEntitlements(input.nextPackageSlug);
  if ((!entitlement.workshop && input.data.workshopId) || (!entitlement.visit && input.data.visitId)) {
    throw new AppError(400, "ACTIVITY_NOT_INCLUDED", "La actividad seleccionada no está incluida en este paquete.");
  }
  if (!entitlement.workshop) return { workshopId: null, visitId: null };
  const packageChanged = input.currentPackageSlug !== input.nextPackageSlug;
  const hasWorkshop = Object.hasOwn(input.data, "workshopId");
  const hasVisit = Object.hasOwn(input.data, "visitId");
  if (entitlement.exclusive && packageChanged && input.currentWorkshopId && input.currentVisitId && !hasWorkshop && !hasVisit) return { workshopId: null, visitId: null };
  return {
    workshopId: hasWorkshop ? (typeof input.data.workshopId === "string" ? input.data.workshopId : null) : input.currentWorkshopId,
    visitId: entitlement.visit ? (hasVisit ? (typeof input.data.visitId === "string" ? input.data.visitId : null) : input.currentVisitId) : null,
  };
}

export async function updateRegistration(input: { id: string; data: Record<string, unknown>; adminId: string; authorization?: string; ipAddress?: string }) {
  await consumeProtectedAction({ token: input.authorization, adminId: input.adminId, action: "EDIT_REGISTRATION", resourceId: input.id });
  const current = await registrationDetail(input.id);
  const packageId = typeof input.data.packageId === "string" ? input.data.packageId : current.packageId;
  const selectedPackage = packageId !== current.packageId ? await prisma.package.findFirst({ where: { id: packageId, eventId: current.eventId, isActive: true } }) : current.package;
  if (!selectedPackage) throw new AppError(400, "INVALID_PACKAGE", "El paquete seleccionado no está disponible.");
  const packageChanged = selectedPackage.id !== current.packageId;
  const assignmentRequested = packageChanged || ["workshopId", "visitId"].some((key) => Object.hasOwn(input.data, key));
  const assignments = assignmentRequested
    ? assignmentsForPackage({ currentPackageSlug: current.package.slug, nextPackageSlug: selectedPackage.slug, currentWorkshopId: current.workshopId, currentVisitId: current.visitId, data: input.data })
    : { workshopId: current.workshopId, visitId: current.visitId };
  if (assignmentRequested) await validateAssignments({ eventId: current.eventId, packageSlug: selectedPackage.slug, ...assignments });

  const isStudent = typeof input.data.isStudent === "boolean" ? input.data.isStudent : current.isStudent;
  const academicLevel = isStudent ? (typeof input.data.academicLevel === "string" ? input.data.academicLevel : current.academicLevel) : "NOT_APPLICABLE";
  const isITHStudent = isStudent && academicLevel === "UNIVERSITY" ? (typeof input.data.isITHStudent === "boolean" ? input.data.isITHStudent : current.isITHStudent) : false;
  const controlNumber = isITHStudent ? cleanOptional(input.data.controlNumber ?? current.controlNumber) ?? null : null;
  const institutionName = isStudent && !isITHStudent ? cleanOptional(input.data.institutionName ?? current.institutionName) ?? null : null;
  const academicChanged = ["isStudent", "academicLevel", "isITHStudent", "controlNumber", "institutionName", "career", "semester"].some((key) => Object.hasOwn(input.data, key));
  if (packageChanged || academicChanged) {
    validatePackageAcademicLevel(selectedPackage.slug, { isStudent, academicLevel, isITHStudent });
    if (isITHStudent && !controlNumber) throw new AppError(400, "CONTROL_NUMBER_REQUIRED", "El número de control es obligatorio para estudiantes del ITH.");
    if (isStudent && !isITHStudent && !institutionName) throw new AppError(400, "INSTITUTION_REQUIRED", "La institución es obligatoria.");
  }

  const price = new Prisma.Decimal(packageChanged ? selectedPackage.price : current.packagePriceSnapshot);
  const nextFinancialStatus = packageChanged ? calculateFinancialStatus(new Prisma.Decimal(current.amountPaid), price) : current.financialStatus;
  if (assignmentRequested && isHighSchoolPackage(selectedPackage.slug) && assignments.workshopId && nextFinancialStatus !== "PAID") {
    throw new AppError(400, "PAYMENT_REQUIRED_FOR_WORKSHOP", "Liquida KILOBYTE antes de elegir un taller.");
  }
  const badgeStyle = typeof input.data.badgeStyle === "string" ? input.data.badgeStyle as BadgeStyle : current.badgeStyle;
  const data: Prisma.RegistrationUncheckedUpdateInput = {
    ...(packageChanged ? {
      packageId: selectedPackage.id, packageNameSnapshot: selectedPackage.name, packagePriceSnapshot: price,
      financialStatus: nextFinancialStatus, status: nextFinancialStatus === "PAID" ? "CONFIRMED" : "PAYMENT_PENDING",
      confirmedAt: nextFinancialStatus === "PAID" ? current.confirmedAt ?? new Date() : null,
    } : {}),
    ...(assignmentRequested ? { workshopId: assignments.workshopId, visitId: assignments.visitId } : {}),
    ...(Object.hasOwn(input.data, "badgeStyle") ? { badgeStyle } : {}),
    ...(typeof input.data.firstName === "string" ? { firstName: input.data.firstName.trim() } : {}),
    ...(typeof input.data.lastName === "string" ? { lastName: input.data.lastName.trim() } : {}),
    ...(Object.hasOwn(input.data, "secondLastName") ? { secondLastName: cleanOptional(input.data.secondLastName) ?? null } : {}),
    ...(Object.hasOwn(input.data, "email") ? { email: cleanOptional(input.data.email)?.toLowerCase() ?? null } : {}),
    ...(typeof input.data.phone === "string" ? { phone: normalizeInternationalPhone(input.data.phone) } : {}),
    ...(academicChanged || packageChanged ? {
      isStudent, academicLevel: academicLevel as AcademicLevel, isITHStudent, controlNumber, institutionName,
      career: isITHStudent ? cleanOptional(input.data.career ?? current.career) ?? null : null,
      semester: isITHStudent ? Number(input.data.semester ?? current.semester) || null : null,
    } : {}),
    ...(Object.hasOwn(input.data, "nss") ? { nss: cleanOptional(input.data.nss) ?? null } : {}),
    ...(Object.hasOwn(input.data, "shirtSize") ? { shirtSize: input.data.shirtSize as string | null } : {}),
    ...(Object.hasOwn(input.data, "notes") ? { notes: cleanOptional(input.data.notes) ?? null } : {}),
  };
  return prisma.$transaction(async (tx) => {
    if (assignments.workshopId !== current.workshopId) {
      await validateHighSchoolWorkshopCapacity(tx, { packageSlug: selectedPackage.slug, workshopId: assignments.workshopId, registrationId: input.id });
    }
    const updated = await tx.registration.update({ where: { id: input.id }, data });
    if (packageChanged) {
      if (nextFinancialStatus === "PAID") await ensureBadge(tx, input.id, badgeStyle);
      else await tx.badge.updateMany({ where: { registrationId: input.id }, data: { status: "REVOKED" } });
    } else if (badgeStyle !== current.badgeStyle) {
      await tx.badge.updateMany({ where: { registrationId: input.id }, data: { style: badgeStyle } });
    }
    await writeAudit(tx, { adminId: input.adminId, action: "REGISTRATION_EDITED", entityType: "Registration", entityId: input.id, metadata: { changedFields: Object.keys(input.data), financialStatus: nextFinancialStatus }, ipAddress: input.ipAddress });
    return updated;
  });
}

export async function recordPayment(input: {
  registrationId: string; amount: number; targetStatus: "PARTIAL" | "PAID"; badgeStyle: BadgeStyle; workshopId?: string | null; visitId?: string | null;
  adminId: string; authorization?: string; ipAddress?: string;
}) {
  await consumeProtectedAction({ token: input.authorization, adminId: input.adminId, action: "RECORD_PAYMENT", resourceId: input.registrationId });
  const registration = await prisma.registration.findFirst({ where: { id: input.registrationId, deletedAt: null }, include: { package: true } });
  if (!registration) throw new AppError(404, "REGISTRATION_NOT_FOUND", "No se encontró el registro.");
  if (registration.financialStatus === "PAID") throw new AppError(409, "REGISTRATION_ALREADY_PAID", "Este registro ya está pagado.");
  const assignments = assignmentsForPackage({ currentPackageSlug: registration.package.slug, nextPackageSlug: registration.package.slug, currentWorkshopId: registration.workshopId, currentVisitId: registration.visitId, data: { workshopId: input.workshopId ?? null, visitId: input.visitId ?? null } });
  await validateAssignments({ eventId: registration.eventId, packageSlug: registration.package.slug, ...assignments });
  const amount = new Prisma.Decimal(input.amount);
  const remaining = Prisma.Decimal.max(new Prisma.Decimal(registration.packagePriceSnapshot).minus(registration.amountPaid), 0);
  if (input.targetStatus === "PAID" && !amount.equals(remaining)) throw new AppError(400, "PAYMENT_MUST_MATCH_REMAINING", `Para marcar como pagado registra exactamente $${remaining.toFixed(2)}.`);
  if (input.targetStatus === "PARTIAL" && amount.greaterThanOrEqualTo(remaining)) throw new AppError(400, "PARTIAL_PAYMENT_TOO_HIGH", `El abono debe ser menor al saldo de $${remaining.toFixed(2)}.`);
  if (registration.package.slug.toLowerCase() === "kilobyte" && assignments.workshopId && input.targetStatus !== "PAID") {
    throw new AppError(400, "PAYMENT_REQUIRED_FOR_WORKSHOP", "Liquida KILOBYTE antes de elegir un taller.");
  }
  return prisma.$transaction(async (tx) => {
    await validateHighSchoolWorkshopCapacity(tx, { packageSlug: registration.package.slug, workshopId: assignments.workshopId, registrationId: registration.id });
    const now = new Date();
    const nextAmount = new Prisma.Decimal(registration.amountPaid).plus(amount);
    const nextStatus = calculateFinancialStatus(nextAmount, new Prisma.Decimal(registration.packagePriceSnapshot));
    const payment = await tx.payment.create({ data: { registrationId: registration.id, amount, currency: "MXN", method: "OTHER", status: "CONFIRMED", kind: "PAYMENT", confirmedByAdminId: input.adminId, confirmedAt: now } });
    const updated = await tx.registration.update({ where: { id: registration.id }, data: {
      amountPaid: nextAmount, financialStatus: nextStatus, paymentOwnerAdminId: registration.paymentOwnerAdminId ?? input.adminId,
      status: nextStatus === "PAID" ? "CONFIRMED" : "PAYMENT_PENDING", confirmedAt: nextStatus === "PAID" ? registration.confirmedAt ?? now : null,
      badgeStyle: input.badgeStyle, workshopId: assignments.workshopId, visitId: assignments.visitId,
    } });
    const badge = nextStatus === "PAID" ? await ensureBadge(tx, registration.id, input.badgeStyle) : null;
    await writeAudit(tx, { adminId: input.adminId, action: nextStatus === "PAID" ? "PAYMENT_COMPLETED" : "PAYMENT_PARTIAL_RECORDED", entityType: "Registration", entityId: registration.id, metadata: { paymentId: payment.id, amount: amount.toFixed(2), badgeId: badge?.id }, ipAddress: input.ipAddress });
    return { payment, registration: updated, badge };
  });
}

export async function voidPayment(input: { paymentId: string; reason: string; adminId: string; authorization?: string; ipAddress?: string }) {
  await consumeProtectedAction({ token: input.authorization, adminId: input.adminId, action: "VOID_PAYMENT", resourceId: input.paymentId });
  const payment = await prisma.payment.findUnique({ where: { id: input.paymentId }, include: { registration: true } });
  if (!payment || payment.kind !== "PAYMENT") throw new AppError(404, "PAYMENT_NOT_FOUND", "No se encontró el movimiento de pago.");
  if (payment.voidedAt) throw new AppError(409, "PAYMENT_ALREADY_VOIDED", "Este movimiento ya fue cancelado.");
  return prisma.$transaction(async (tx) => {
    const now = new Date();
    const nextAmount = Prisma.Decimal.max(new Prisma.Decimal(payment.registration.amountPaid).minus(payment.amount), 0);
    const nextStatus = calculateFinancialStatus(nextAmount, new Prisma.Decimal(payment.registration.packagePriceSnapshot));
    await tx.payment.update({ where: { id: payment.id }, data: { voidedAt: now, voidedByAdminId: input.adminId, reversalReason: input.reason } });
    const reversal = await tx.payment.create({ data: { registrationId: payment.registrationId, amount: payment.amount.negated(), currency: payment.currency, method: payment.method, status: "CONFIRMED", kind: "VOID", reversesPaymentId: payment.id, reversalReason: input.reason, confirmedByAdminId: input.adminId, confirmedAt: now } });
    const registration = await tx.registration.update({ where: { id: payment.registrationId }, data: { amountPaid: nextAmount, financialStatus: nextStatus, status: nextStatus === "PAID" ? "CONFIRMED" : "PAYMENT_PENDING", confirmedAt: nextStatus === "PAID" ? payment.registration.confirmedAt : null } });
    if (nextStatus !== "PAID") await tx.badge.updateMany({ where: { registrationId: payment.registrationId }, data: { status: "REVOKED" } });
    await writeAudit(tx, { adminId: input.adminId, action: "PAYMENT_VOIDED", entityType: "Registration", entityId: payment.registrationId, metadata: { paymentId: payment.id, reversalId: reversal.id, reason: input.reason }, ipAddress: input.ipAddress });
    return { payment: reversal, registration };
  });
}

export async function cancelReservation(input: { registrationId: string; reason: string; adminId: string; authorization?: string; ipAddress?: string }) {
  await consumeProtectedAction({ token: input.authorization, adminId: input.adminId, action: "CANCEL_RESERVATION", resourceId: input.registrationId });
  const registration = await prisma.registration.findFirst({ where: { id: input.registrationId, deletedAt: null } });
  if (!registration) throw new AppError(404, "REGISTRATION_NOT_FOUND", "No se encontró el registro.");
  return prisma.$transaction(async (tx) => {
    const refund = new Prisma.Decimal(registration.amountPaid).greaterThan(0) ? await tx.payment.create({ data: { registrationId: registration.id, amount: new Prisma.Decimal(registration.amountPaid).negated(), currency: "MXN", method: "OTHER", status: "CONFIRMED", kind: "REFUND", reversalReason: input.reason, confirmedByAdminId: input.adminId, confirmedAt: new Date() } }) : null;
    const updated = await tx.registration.update({ where: { id: registration.id }, data: { amountPaid: 0, financialStatus: "UNPAID", status: "PENDING_CONTACT", confirmedAt: null, workshopId: null, visitId: null } });
    await tx.badge.updateMany({ where: { registrationId: registration.id }, data: { status: "REVOKED" } });
    await writeAudit(tx, { adminId: input.adminId, action: "RESERVATION_CANCELLED", entityType: "Registration", entityId: registration.id, metadata: { refundId: refund?.id, amount: String(registration.amountPaid), reason: input.reason }, ipAddress: input.ipAddress });
    return updated;
  });
}

export async function cancelOrDeleteRegistration(input: { id: string; adminId: string; authorization?: string; action: Extract<ProtectedAction, "CANCEL_REGISTRATION" | "DELETE_REGISTRATION">; ipAddress?: string }) {
  await consumeProtectedAction({ token: input.authorization, adminId: input.adminId, action: input.action, resourceId: input.id });
  return prisma.$transaction(async (tx) => {
    const registration = await tx.registration.findFirst({ where: { id: input.id, deletedAt: null } });
    if (!registration) throw new AppError(404, "REGISTRATION_NOT_FOUND", "No se encontró el registro.");
    const updated = await tx.registration.update({ where: { id: input.id }, data: { status: "CANCELLED", ...(input.action === "DELETE_REGISTRATION" ? { deletedAt: new Date() } : {}) } });
    await tx.badge.updateMany({ where: { registrationId: input.id }, data: { status: "REVOKED" } });
    await writeAudit(tx, { adminId: input.adminId, action: input.action === "DELETE_REGISTRATION" ? "REGISTRATION_SOFT_DELETED" : "REGISTRATION_CANCELLED", entityType: "Registration", entityId: input.id, ipAddress: input.ipAddress });
    return updated;
  });
}
