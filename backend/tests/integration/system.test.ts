import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { app } from "../../src/app.js";
import { prisma } from "../../src/db/prisma.js";

const adminEmail = process.env.ADMIN_SEED_EMAIL || "admin@proxy.com";
const adminPassword = process.env.TEST_ADMIN_PASSWORD!;
const adminPin = process.env.TEST_ADMIN_PIN!;
const agent = request.agent(app);
let csrf = "";
let packageId = "";
let publicRegistrationId = "";
let publicFolio = "";
let adminRegistrationId = "";
let attendanceSessionId = "";

function csrfPost(path: string) {
    return agent.post(path).set("x-csrf-token", csrf);
}

beforeAll(async () => {
    expect(adminPassword).toBeTruthy();
    expect(adminPin).toBeTruthy();
    const packages = await prisma.package.findMany({ orderBy: { displayOrder: "asc" } });
    packageId = packages[0]!.id;
});

afterAll(async () => {
    await prisma.$disconnect();
});

describe("área pública", () => {
    it("publica evento y paquetes activos", async () => {
        const event = await request(app).get("/api/public/event").expect(200);
        const packages = await request(app).get("/api/public/packages").expect(200);
        expect(event.body.data.timezone).toBe("America/Hermosillo");
        expect(packages.body.data).toHaveLength(4);
    });

    it("rechaza datos académicos inválidos", async () => {
        const response = await request(app).post("/api/public/registrations").send({
            packageId, firstName: "Ana", lastName: "López", email: "ana@example.com", phone: "6621230001",
            isStudent: true, academicLevel: "UNIVERSITY", isITHStudent: true,
            privacyConsent: true, whatsappConsent: true, website: "",
        }).expect(400);
        expect(response.body.error.code).toBe("VALIDATION_ERROR");
    });

    it("crea una solicitud válida con folio y enlace de WhatsApp", async () => {
        const response = await request(app)
            .post("/api/public/registrations")
            .set("idempotency-key", "integration-public-1")
            .send({
                packageId, firstName: "Nitzia", lastName: "Covarrubias", email: "nitzia.integration@example.com", phone: "6621230002",
                isStudent: true, academicLevel: "UNIVERSITY", isITHStudent: true, controlNumber: "INT-0001",
                career: "Ingeniería en Sistemas Computacionales", semester: 6, privacyConsent: true, whatsappConsent: true, website: "",
            })
            .expect(201);
        expect(response.body.data.folio).toMatch(/^PX26-/);
        expect(response.body.data.whatsapp.link).toContain("wa.me");
        publicFolio = response.body.data.folio;
        publicRegistrationId = (await prisma.registration.findUniqueOrThrow({ where: { folio: publicFolio } })).id;
    });

    it("la llave de idempotencia evita el doble envío", async () => {
        const payload = {
            packageId, firstName: "Nitzia", lastName: "Covarrubias", email: "nitzia.integration@example.com", phone: "6621230002",
            isStudent: true, academicLevel: "UNIVERSITY", isITHStudent: true, controlNumber: "INT-0001",
            career: "Ingeniería en Sistemas Computacionales", semester: 6, privacyConsent: true, whatsappConsent: true, website: "",
        };
        const response = await request(app).post("/api/public/registrations").set("idempotency-key", "integration-public-1").send(payload).expect(200);
        expect(response.body.data.idempotent).toBe(true);
        expect(await prisma.registration.count({ where: { submissionKey: "integration-public-1" } })).toBe(1);
    });
});

describe("autenticación y administración", () => {
    it("protege las rutas administrativas", async () => {
        await request(app).get("/api/admin/registrations").expect(401);
    });

    it("rechaza credenciales incorrectas y acepta las configuradas", async () => {
        await agent.post("/api/admin/auth/login").send({ email: adminEmail, password: "incorrecta" }).expect(401);
        const response = await agent.post("/api/admin/auth/login").send({ email: adminEmail, password: adminPassword }).expect(200);
        csrf = response.body.data.csrfToken;
        expect(response.body.data.user.email).toBe(adminEmail);
        await agent.get("/api/admin/auth/me").expect(200);
    });

    it("crea manualmente un participante, confirma pago y genera carnet", async () => {
        const response = await csrfPost("/api/admin/registrations").send({
            packageId, firstName: "Participante", lastName: "Prueba", secondLastName: "Admin", email: "admin.participant@example.com", phone: "6621230003",
            isStudent: false, academicLevel: "NOT_APPLICABLE", isITHStudent: false, notes: "Integración",
            payment: { amount: 1000, currency: "MXN", method: "CASH", status: "CONFIRMED", reference: "CAJA-1" },
        }).expect(201);
        adminRegistrationId = response.body.data.registration.id;
        expect(response.body.data.confirmation.registration.status).toBe("CONFIRMED");
        const badge = await prisma.badge.findUniqueOrThrow({ where: { registrationId: adminRegistrationId } });
        expect(badge.qrToken).not.toContain("Participante");
        expect(JSON.stringify(response.body)).not.toContain(badge.qrToken);
    });

    it("genera PNG, PDF individual y PDF por lote", async () => {
        const png = await agent.get(`/api/admin/badges/${adminRegistrationId}/png`).expect(200);
        expect(png.headers["content-type"]).toContain("image/png");
        expect(png.body.length).toBeGreaterThan(10_000);
        const pdf = await agent.get(`/api/admin/badges/${adminRegistrationId}/pdf`).expect(200);
        expect(pdf.headers["content-type"]).toContain("application/pdf");
        expect(pdf.body.subarray(0, 4).toString()).toBe("%PDF");
        const batch = await csrfPost("/api/admin/badges/batch-pdf").send({ registrationIds: [adminRegistrationId] }).expect(200);
        expect(batch.body.subarray(0, 4).toString()).toBe("%PDF");
    });

    it("valida el NIP y bloquea autorizaciones reutilizadas o expiradas", async () => {
        await csrfPost("/api/admin/auth/confirm-action").send({ pin: "0000", action: "EDIT_REGISTRATION", resourceId: adminRegistrationId }).expect(401);
        const authorization = await csrfPost("/api/admin/auth/confirm-action").send({ pin: adminPin, action: "EDIT_REGISTRATION", resourceId: adminRegistrationId }).expect(200);
        const token = authorization.body.data.token;
        await agent.patch(`/api/admin/registrations/${adminRegistrationId}`).set("x-csrf-token", csrf).set("x-action-authorization", token).send({ notes: "Editado con autorización" }).expect(200);
        await agent.patch(`/api/admin/registrations/${adminRegistrationId}`).set("x-csrf-token", csrf).set("x-action-authorization", token).send({ notes: "Reutilizado" }).expect(403);

        const expired = await csrfPost("/api/admin/auth/confirm-action").send({ pin: adminPin, action: "EDIT_REGISTRATION", resourceId: adminRegistrationId }).expect(200);
        await prisma.actionAuthorization.updateMany({ where: { resourceId: adminRegistrationId, usedAt: null }, data: { expiresAt: new Date(Date.now() - 1000) } });
        await agent.patch(`/api/admin/registrations/${adminRegistrationId}`).set("x-csrf-token", csrf).set("x-action-authorization", expired.body.data.token).send({ notes: "Expirado" }).expect(403);
    });
});

describe("control de asistencias", () => {
    it("abre una sesión y bloquea una segunda sesión abierta", async () => {
        const first = await csrfPost("/api/admin/attendance-sessions").send({ name: "Entrada integración", description: "Prueba" }).expect(201);
        attendanceSessionId = first.body.data.id;
        const second = await csrfPost("/api/admin/attendance-sessions").send({ name: "Segunda sesión" }).expect(409);
        expect(second.body.error.code).toBe("ATTENDANCE_ALREADY_OPEN");
    });

    it("registra QR y evita asistencia duplicada", async () => {
        const badge = await prisma.badge.findUniqueOrThrow({ where: { registrationId: adminRegistrationId } });
        const first = await csrfPost(`/api/admin/attendance-sessions/${attendanceSessionId}/scan`).send({ qrToken: badge.qrToken, source: "QR_CAMERA" }).expect(201);
        expect(first.body.data.status).toBe("REGISTERED");
        const duplicate = await csrfPost(`/api/admin/attendance-sessions/${attendanceSessionId}/scan`).send({ qrToken: badge.qrToken, source: "QR_CAMERA" }).expect(200);
        expect(duplicate.body.data.status).toBe("ALREADY_REGISTERED");
        expect(await prisma.attendanceRecord.count({ where: { attendanceSessionId, registrationId: adminRegistrationId } })).toBe(1);
    });

    it("muestra la asistencia en el perfil", async () => {
        const profile = await agent.get(`/api/admin/registrations/${adminRegistrationId}`).expect(200);
        expect(profile.body.data.attendanceRecords).toHaveLength(1);
    });

    it("rechaza un carnet revocado", async () => {
        const authorization = await csrfPost("/api/admin/auth/confirm-action").send({ pin: adminPin, action: "REVOKE_BADGE", resourceId: publicRegistrationId }).expect(200);
        await prisma.registration.update({ where: { id: publicRegistrationId }, data: { status: "CONFIRMED", confirmedAt: new Date() } });
        const publicBadge = await prisma.badge.create({ data: { registrationId: publicRegistrationId, qrToken: "integration-revoked-token" } });
        await agent.post(`/api/admin/badges/${publicRegistrationId}/revoke`).set("x-csrf-token", csrf).set("x-action-authorization", authorization.body.data.token).expect(200);
        const scan = await csrfPost(`/api/admin/attendance-sessions/${attendanceSessionId}/scan`).send({ qrToken: publicBadge.qrToken, source: "QR_CAMERA" }).expect(403);
        expect(scan.body.error.code).toBe("BADGE_REVOKED");
    });

    it("finaliza la sesión y rechaza nuevos escaneos", async () => {
        await csrfPost(`/api/admin/attendance-sessions/${attendanceSessionId}/close`).expect(200);
        const badge = await prisma.badge.findUniqueOrThrow({ where: { registrationId: adminRegistrationId } });
        const response = await csrfPost(`/api/admin/attendance-sessions/${attendanceSessionId}/scan`).send({ qrToken: badge.qrToken, source: "QR_CAMERA" }).expect(409);
        expect(response.body.error.code).toBe("ATTENDANCE_CLOSED");
    });

    it("aplica borrado lógico y conserva pago, carnet y asistencia", async () => {
        const authorization = await csrfPost("/api/admin/auth/confirm-action").send({ pin: adminPin, action: "DELETE_REGISTRATION", resourceId: adminRegistrationId }).expect(200);
        await agent.delete(`/api/admin/registrations/${adminRegistrationId}`).set("x-csrf-token", csrf).set("x-action-authorization", authorization.body.data.token).expect(200);
        const registration = await prisma.registration.findUniqueOrThrow({ where: { id: adminRegistrationId } });
        expect(registration.deletedAt).not.toBeNull();
        expect(await prisma.payment.count({ where: { registrationId: adminRegistrationId } })).toBeGreaterThan(0);
        expect(await prisma.badge.count({ where: { registrationId: adminRegistrationId } })).toBe(1);
        expect(await prisma.attendanceRecord.count({ where: { registrationId: adminRegistrationId } })).toBe(1);
    });
});