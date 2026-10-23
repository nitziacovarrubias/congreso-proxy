import request from "supertest";
import type { Response as SuperAgentResponse } from "superagent";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { app } from "../../src/app.js";
import { prisma } from "../../src/db/prisma.js";

const adminEmail = process.env.ADMIN_SEED_EMAIL || "admin@proxy.com";
const adminPassword = process.env.TEST_ADMIN_PASSWORD!;
const paymentUsername = "23330557";
const eventOperatorUsername = "23330543";
const paymentPassword = process.env.TEST_PAYMENT_PASSWORD!;
const attendanceEmail = process.env.ATTENDANCE_OPERATOR_EMAIL!;
const attendancePassword = process.env.TEST_ATTENDANCE_PASSWORD!;
const admin = request.agent(app); const payment = request.agent(app); const attendance = request.agent(app); const eventOperator = request.agent(app);
let adminCsrf = ""; let paymentCsrf = ""; let attendanceCsrf = ""; let eventOperatorCsrf = "";
let megaId = ""; let gigaId = ""; let teraId = ""; let registrationId = ""; let publicId = ""; let publicFolio = ""; let eventSessionId = ""; let workshopSessionId = ""; let paymentOneId = "";
let workshopId = ""; let visitId = "";
const browserToken = "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef";

function post(agent: ReturnType<typeof request.agent>, csrf: string, path: string) { return agent.post(path).set("x-csrf-token", csrf); }
async function authorize(agent: ReturnType<typeof request.agent>, csrf: string, password: string, action: string, resourceId: string) {
  const response = await post(agent, csrf, "/api/admin/auth/confirm-action").send({ password, action, resourceId }).expect(200);
  return response.body.data.token as string;
}
function binaryParser(response: SuperAgentResponse, callback: (error: Error | null, body?: Buffer) => void) { const chunks: Buffer[] = []; response.on("data", (chunk) => chunks.push(Buffer.from(chunk))); response.on("end", () => callback(null, Buffer.concat(chunks))); response.on("error", callback); }

beforeAll(async () => {
  const packages = await prisma.package.findMany({ orderBy: { displayOrder: "asc" } });
  megaId = packages.find((item) => item.slug === "megabyte")!.id; gigaId = packages.find((item) => item.slug === "gigabyte")!.id; teraId = packages.find((item) => item.slug === "terabyte")!.id;
  const activities = await prisma.activity.findMany({ orderBy: { displayOrder: "asc" } });
  workshopId = activities.find((item) => item.type === "WORKSHOP")!.id; visitId = activities.find((item) => item.type === "VISIT")!.id;
});
afterAll(() => prisma.$disconnect());

describe("registro público", () => {
  it("1. publica evento y paquetes", async () => { expect((await request(app).get("/api/public/event").expect(200)).body.data.timezone).toBe("America/Hermosillo"); expect((await request(app).get("/api/public/packages").expect(200)).body.data).toHaveLength(6); });
  it("2. valida datos académicos", async () => { const response = await request(app).post("/api/public/registrations").send({ packageId: megaId, firstName: "Ana", lastName: "López", email: "ana@proxy.test", phone: "+526621230001", isStudent: true, academicLevel: "UNIVERSITY", isITHStudent: true, privacyConsent: true, website: "" }).expect(400); expect(response.body.error.code).toBe("VALIDATION_ERROR"); });
  it("3. crea registro MEGABYTE a $600 y almacena solo el hash del token", async () => { const response = await request(app).post("/api/public/registrations").set("idempotency-key", "roles-public-1").set("x-registration-token", browserToken).send({ packageId: megaId, firstName: "Nitzia", lastName: "Prueba", email: "public.roles@proxy.test", phone: "+526621230002", isStudent: false, academicLevel: "NOT_APPLICABLE", isITHStudent: false, privacyConsent: true, website: "" }).expect(201); publicFolio = response.body.data.folio; const row = await prisma.registration.findUniqueOrThrow({ where: { folio: publicFolio } }); publicId = row.id; expect(row.browserTokenHash).toHaveLength(64); expect(row.financialStatus).toBe("UNPAID"); expect(Number(row.packagePriceSnapshot)).toBe(600); });
  it("4. recupera el folio y evita doble envío", async () => { expect((await request(app).get("/api/public/registrations/current").set("x-registration-token", browserToken).expect(200)).body.data.folio).toBe(publicFolio); const again = await request(app).post("/api/public/registrations").set("idempotency-key", "roles-public-1").set("x-registration-token", browserToken).send({ packageId: megaId, firstName: "Nitzia", lastName: "Prueba", email: "public.roles@proxy.test", phone: "+526621230002", isStudent: false, academicLevel: "NOT_APPLICABLE", isITHStudent: false, privacyConsent: true, website: "" }).expect(200); expect(again.body.data.idempotent).toBe(true); });
});

describe("roles y pagos", () => {
  it("5. protege rutas privadas", async () => { await request(app).get("/api/admin/registrations").expect(401); });
  it("6. inicia los tres tipos de cuenta y los ocho operadores", async () => {
    const a = await admin.post("/api/admin/auth/login").send({ identifier: adminEmail, password: adminPassword }).expect(200); adminCsrf = a.body.data.csrfToken; expect(a.body.data.user.role).toBe("SUPER_ADMIN");
    const p = await payment.post("/api/admin/auth/login").send({ identifier: paymentUsername, password: paymentPassword }).expect(200); paymentCsrf = p.body.data.csrfToken; expect(p.body.data.user.permissions).toContain("PAYMENTS_WRITE");
    const e = await eventOperator.post("/api/admin/auth/login").send({ identifier: eventOperatorUsername, password: paymentPassword }).expect(200); eventOperatorCsrf = e.body.data.csrfToken;
    expect(e.body.data.user.permissions).toEqual(expect.arrayContaining(["PAYMENTS_WRITE", "ATTENDANCE_MANAGE", "SCANNER_USE", "BADGES_MANAGE"]));
    const t = await attendance.post("/api/admin/auth/login").send({ identifier: attendanceEmail, password: attendancePassword }).expect(200); attendanceCsrf = t.body.data.csrfToken; expect(t.body.data.user.fullName).toBe("Operador Asistencias");
    await request(app).post("/api/admin/auth/login").send({ identifier: "C23331086", password: paymentPassword }).expect(200);
    expect(await prisma.adminUser.count({ where: { role: "PAYMENT_OPERATOR", isActive: true } })).toBe(8);
  });
  it("7. aplica permisos base, adicionales y administración protegida", async () => {
    await attendance.patch(`/api/admin/badges/packages/${megaId}`).set("x-csrf-token", attendanceCsrf).send({ price: 10 }).expect(403);
    await payment.get("/api/admin/financials").expect(403);
    await payment.get(`/api/admin/badges/${publicId}/preview`).expect(403);
    await eventOperator.get("/api/admin/attendance-sessions").expect(200);
    await eventOperator.get("/api/admin/users").expect(403);

    const users = await admin.get("/api/admin/users").expect(200);
    const selected = users.body.data.users.find((user: { username: string }) => user.username === eventOperatorUsername);
    expect(selected.extraPermissions).toEqual(expect.arrayContaining(["ATTENDANCE_MANAGE", "SCANNER_USE", "BADGES_MANAGE"]));
    const attendanceUser = users.body.data.users.find((user: { username: string }) => user.username === attendanceEmail);
    const grant = await authorize(admin, adminCsrf, adminPassword, "MANAGE_USER_PERMISSIONS", attendanceUser.id);
    const updated = await admin.patch(`/api/admin/users/${attendanceUser.id}/permissions`).set("x-csrf-token", adminCsrf)
      .set("x-action-authorization", grant).send({ extraPermissions: ["BADGES_MANAGE"] }).expect(200);
    expect(updated.body.data.permissions).toContain("BADGES_MANAGE");
    const restore = await authorize(admin, adminCsrf, adminPassword, "MANAGE_USER_PERMISSIONS", attendanceUser.id);
    await admin.patch(`/api/admin/users/${attendanceUser.id}/permissions`).set("x-csrf-token", adminCsrf)
      .set("x-action-authorization", restore).send({ extraPermissions: [] }).expect(200);
    expect(eventOperatorCsrf).toBeTruthy();
  });
  it("8. crea un participante manual", async () => { const response = await post(payment, paymentCsrf, "/api/admin/registrations").send({ packageId: teraId, firstName: "Participante", lastName: "Integración", email: "participant.roles@proxy.test", phone: "+526621230003", isStudent: false, academicLevel: "NOT_APPLICABLE", isITHStudent: false }).expect(201); registrationId = response.body.data.registration.id; expect(response.body.data.registration.financialStatus).toBe("UNPAID"); });
  it("9. conserva el precio histórico al cambiar Configuración", async () => { const before = await prisma.registration.findUniqueOrThrow({ where: { id: registrationId } }); await admin.patch(`/api/admin/badges/packages/${teraId}`).set("x-csrf-token", adminCsrf).send({ price: Number(before.packagePriceSnapshot) + 20 }).expect(200); expect((await prisma.registration.findUniqueOrThrow({ where: { id: registrationId } })).packagePriceSnapshot.equals(before.packagePriceSnapshot)).toBe(true); });
  it("10. rechaza contraseña incorrecta", async () => { await post(payment, paymentCsrf, "/api/admin/auth/confirm-action").send({ password: "incorrecta", action: "RECORD_PAYMENT", resourceId: registrationId }).expect(401); });
  it("11. registra un abono inmutable y asigna responsable", async () => { const token = await authorize(payment, paymentCsrf, paymentPassword, "RECORD_PAYMENT", registrationId); const response = await payment.post(`/api/admin/registrations/${registrationId}/payments`).set("x-csrf-token", paymentCsrf).set("x-action-authorization", token).send({ amount: 300, targetStatus: "PARTIAL", badgeStyle: "PINK", workshopId, visitId }).expect(201); paymentOneId = response.body.data.payment.id; const row = await prisma.registration.findUniqueOrThrow({ where: { id: registrationId }, include: { paymentOwner: true } }); expect(row.financialStatus).toBe("PARTIAL"); expect(row.paymentOwner?.username).toBe(paymentUsername); expect(await prisma.badge.count({ where: { registrationId } })).toBe(0); });
  it("12. exige el saldo exacto para liquidar", async () => { const row = await prisma.registration.findUniqueOrThrow({ where: { id: registrationId } }); const token = await authorize(payment, paymentCsrf, paymentPassword, "RECORD_PAYMENT", registrationId); await payment.post(`/api/admin/registrations/${registrationId}/payments`).set("x-csrf-token", paymentCsrf).set("x-action-authorization", token).send({ amount: 1, targetStatus: "PAID", badgeStyle: "PINK", workshopId, visitId }).expect(400); expect(Number(row.amountPaid)).toBe(300); });
  it("13. liquida y genera carnet automáticamente", async () => { const row = await prisma.registration.findUniqueOrThrow({ where: { id: registrationId } }); const remaining = Number(row.packagePriceSnapshot) - Number(row.amountPaid); const token = await authorize(payment, paymentCsrf, paymentPassword, "RECORD_PAYMENT", registrationId); await payment.post(`/api/admin/registrations/${registrationId}/payments`).set("x-csrf-token", paymentCsrf).set("x-action-authorization", token).send({ amount: remaining, targetStatus: "PAID", badgeStyle: "GREEN", workshopId, visitId }).expect(201); expect((await prisma.registration.findUniqueOrThrow({ where: { id: registrationId } })).financialStatus).toBe("PAID"); expect((await prisma.badge.findUniqueOrThrow({ where: { registrationId } })).style).toBe("GREEN"); });
  it("14. limita carnets a cuentas autorizadas y mantiene PNG/PDF", async () => { await payment.get(`/api/admin/badges/${registrationId}/png`).expect(403); const allowedPng = await eventOperator.get(`/api/admin/badges/${registrationId}/png`).expect(200); expect(allowedPng.headers["content-type"]).toContain("image/png"); const png = await admin.get(`/api/admin/badges/${registrationId}/png`).expect(200); expect(png.headers["content-type"]).toContain("image/png"); const pdf = await admin.get(`/api/admin/badges/${registrationId}/pdf`).expect(200); expect(pdf.body.subarray(0, 4).toString()).toBe("%PDF"); });
  it("15. cancela un movimiento y revoca el carnet", async () => { const token = await authorize(payment, paymentCsrf, paymentPassword, "VOID_PAYMENT", paymentOneId); await payment.post(`/api/admin/registrations/${registrationId}/payments/${paymentOneId}/void`).set("x-csrf-token", paymentCsrf).set("x-action-authorization", token).send({ reason: "Corrección de captura de prueba" }).expect(200); expect((await prisma.registration.findUniqueOrThrow({ where: { id: registrationId } })).financialStatus).toBe("PARTIAL"); expect((await prisma.badge.findUniqueOrThrow({ where: { registrationId } })).status).toBe("REVOKED"); });
  it("16. cambia TERABYTE a MEGABYTE sin perder pagos, folio, carnet ni actividades", async () => {
    const before = await prisma.registration.findUniqueOrThrow({ where: { id: registrationId }, include: { badge: true } });
    const paymentCount = await prisma.payment.count({ where: { registrationId } });
    const token = await authorize(payment, paymentCsrf, paymentPassword, "EDIT_REGISTRATION", registrationId);
    await payment.patch(`/api/admin/registrations/${registrationId}`).set("x-csrf-token", paymentCsrf)
      .set("x-action-authorization", token).send({ packageId: megaId }).expect(200);
    const after = await prisma.registration.findUniqueOrThrow({ where: { id: registrationId }, include: { badge: true } });
    expect(after.packageId).toBe(megaId);
    expect(after.packageNameSnapshot).toBe("MEGABYTE");
    expect(Number(after.packagePriceSnapshot)).toBe(600);
    expect(after.folio).toBe(before.folio);
    expect(after.amountPaid.equals(before.amountPaid)).toBe(true);
    expect(after.workshopId).toBe(before.workshopId);
    expect(after.visitId).toBe(before.visitId);
    expect(after.badge?.id).toBe(before.badge?.id);
    expect(after.badge?.status).toBe("ACTIVE");
    expect(await prisma.payment.count({ where: { registrationId } })).toBe(paymentCount);
  });
  it("17. valida reglas de Gigabyte", async () => { const token = await authorize(payment, paymentCsrf, paymentPassword, "EDIT_REGISTRATION", registrationId); const response = await payment.patch(`/api/admin/registrations/${registrationId}`).set("x-csrf-token", paymentCsrf).set("x-action-authorization", token).send({ packageId: gigaId, workshopId, visitId }).expect(400); expect(response.body.error.code).toBe("ACTIVITY_SELECTION_EXCLUSIVE"); });
});

describe("asistencias y financieros", () => {
  it("18. permite sesiones simultáneas de tipos distintos", async () => { const first = await post(attendance, attendanceCsrf, "/api/admin/attendance-sessions").send({ name: "Entrada general", type: "EVENT", responsibleName: "Staff Acceso" }).expect(201); eventSessionId = first.body.data.id; const second = await post(attendance, attendanceCsrf, "/api/admin/attendance-sessions").send({ name: "Taller integración", type: "WORKSHOP", activityId: workshopId, responsibleName: "Staff Taller" }).expect(201); workshopSessionId = second.body.data.id; expect((await prisma.attendanceSession.count({ where: { status: "OPEN" } }))).toBe(2); });
  it("19. rechaza actividad incorrecta e informa la permitida", async () => { const other = await prisma.activity.findFirstOrThrow({ where: { type: "WORKSHOP", id: { not: workshopId } } }); const session = await post(attendance, attendanceCsrf, "/api/admin/attendance-sessions").send({ name: "Taller no asignado", type: "WORKSHOP", activityId: other.id, responsibleName: "Staff Otro" }).expect(201); const badge = await prisma.badge.findUniqueOrThrow({ where: { registrationId } }); await prisma.registration.update({ where: { id: registrationId }, data: { financialStatus: "PAID" } }); await prisma.badge.update({ where: { id: badge.id }, data: { status: "ACTIVE" } }); const response = await post(attendance, attendanceCsrf, `/api/admin/attendance-sessions/${session.body.data.id}/scan`).send({ qrToken: badge.qrToken, source: "QR_CAMERA" }).expect(403); expect(response.body.message).toContain("Taller permitido"); });
  it("20. registra asistencia general y evita duplicados", async () => { const badge = await prisma.badge.findUniqueOrThrow({ where: { registrationId } }); const first = await post(attendance, attendanceCsrf, `/api/admin/attendance-sessions/${eventSessionId}/scan`).send({ qrToken: badge.qrToken, source: "QR_CAMERA" }).expect(201); expect(first.body.data.status).toBe("REGISTERED"); const again = await post(attendance, attendanceCsrf, `/api/admin/attendance-sessions/${eventSessionId}/scan`).send({ qrToken: badge.qrToken, source: "QR_CAMERA" }).expect(200); expect(again.body.data.status).toBe("ALREADY_REGISTERED"); });
  it("21. exporta asistencia y financieros con fecha y hora", async () => { const attendanceExport = await attendance.get(`/api/admin/attendance-sessions/${eventSessionId}/export`).buffer(true).parse(binaryParser).expect(200); expect(attendanceExport.body.subarray(0, 2).toString()).toBe("PK"); const financeExport = await admin.get("/api/admin/financials/export").buffer(true).parse(binaryParser).expect(200); expect(financeExport.body.subarray(0, 2).toString()).toBe("PK"); const finance = (await admin.get("/api/admin/financials").expect(200)).body.data; expect(finance.daily.length).toBeGreaterThan(0); expect(Number.isNaN(Date.parse(finance.movements[0].occurredAt))).toBe(false); });
  it("22. cierra sesiones y conserva el historial", async () => { await post(attendance, attendanceCsrf, `/api/admin/attendance-sessions/${eventSessionId}/close`).expect(200); expect((await prisma.attendanceRecord.count({ where: { registrationId } }))).toBe(1); expect((await prisma.payment.count({ where: { registrationId } }))).toBeGreaterThan(2); expect(workshopSessionId).toBeTruthy(); });
});
