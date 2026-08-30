import request from "supertest";
import type { Response as SuperAgentResponse } from "superagent";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { app } from "../../src/app.js";
import { prisma } from "../../src/db/prisma.js";

const adminEmail = process.env.ADMIN_SEED_EMAIL || "admin@proxy.com";
const adminPassword = process.env.TEST_ADMIN_PASSWORD!;
const adminPin = process.env.TEST_ADMIN_PIN!;
const agent = request.agent(app);
let csrf = "";
let packageId = "";
let alternatePackageId = "";
let publicRegistrationId = "";
let publicFolio = "";
let adminRegistrationId = "";
let attendanceSessionId = "";
const publicBrowserToken = "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef";

function csrfPost(path: string) {
    return agent.post(path).set("x-csrf-token", csrf);
}

function binaryParser(
    response: SuperAgentResponse,
    callback: (error: Error | null, body?: Buffer) => void,
) {
    const chunks: Buffer[] = [];
    response.on("data", (chunk) => chunks.push(Buffer.from(chunk)));
    response.on("end", () => callback(null, Buffer.concat(chunks)));
    response.on("error", (error) => callback(error));
}

beforeAll(async () => {
    expect(adminPassword).toBeTruthy();
    expect(adminPin).toBeTruthy();
    const packages = await prisma.package.findMany({ orderBy: { displayOrder: "asc" } });
    packageId = packages[0]!.id;
    alternatePackageId = packages[1]!.id;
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
            packageId, firstName: "Ana", lastName: "López", email: "ana@example.com", phone: "+526621230001",
            isStudent: true, academicLevel: "UNIVERSITY", isITHStudent: true,
            privacyConsent: true, website: "",
        }).expect(400);
        expect(response.body.error.code).toBe("VALIDATION_ERROR");
    });

    it("crea una solicitud válida y termina el flujo con su folio", async () => {
        const response = await request(app)
            .post("/api/public/registrations")
            .set("idempotency-key", "integration-public-1")
            .set("x-registration-token", publicBrowserToken)
            .send({
                packageId, firstName: "Nitzia", lastName: "Covarrubias", email: "nitzia.integration@example.com", phone: "+526621230002",
                isStudent: true, academicLevel: "UNIVERSITY", isITHStudent: true, controlNumber: "INT-0001",
                career: "Ingeniería en Sistemas Computacionales", semester: 5, privacyConsent: true, website: "",
            })
            .expect(201);
        expect(response.body.data.folio).toMatch(/^PX26-/);
        expect(response.body.data.whatsapp).toBeUndefined();
        expect(response.body.data.registrationToken).toBe(publicBrowserToken);
        expect(response.body.data.package).toBeTruthy();
        publicFolio = response.body.data.folio;
        const stored = await prisma.registration.findUniqueOrThrow({ where: { folio: publicFolio } });
        publicRegistrationId = stored.id;
        expect(stored.browserTokenHash).toHaveLength(64);
        expect(stored.browserTokenHash).not.toBe(publicBrowserToken);
    });

    it("recupera el folio mediante el token local sin revelar datos personales", async () => {
        const response = await request(app)
            .get("/api/public/registrations/current")
            .set("x-registration-token", publicBrowserToken)
            .expect(200);
        expect(response.headers["cache-control"]).toBe("no-store");
        expect(response.body.data.folio).toBe(publicFolio);
        expect(response.body.data.package).toBeTruthy();
        expect(response.body.data.email).toBeUndefined();
        expect(response.body.data.phone).toBeUndefined();

        await request(app)
            .get("/api/public/registrations/current")
            .set("x-registration-token", "ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff")
            .expect(404);
    });

    it("la llave de idempotencia evita el doble envío", async () => {
        const payload = {
            packageId, firstName: "Nitzia", lastName: "Covarrubias", email: "nitzia.integration@example.com", phone: "+526621230002",
            isStudent: true, academicLevel: "UNIVERSITY", isITHStudent: true, controlNumber: "INT-0001",
            career: "Ingeniería en Sistemas Computacionales", semester: 5, privacyConsent: true, website: "",
        };
        const response = await request(app)
            .post("/api/public/registrations")
            .set("idempotency-key", "integration-public-1")
            .set("x-registration-token", publicBrowserToken)
            .send(payload)
            .expect(200);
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

    it("crea manualmente un participante como no pagado", async () => {
        const response = await csrfPost("/api/admin/registrations").send({
            packageId, firstName: "Participante", lastName: "Prueba", secondLastName: "Admin", email: "admin.participant@example.com", phone: "+526621230003",
            isStudent: false, academicLevel: "NOT_APPLICABLE", isITHStudent: false, notes: "Integración",
        }).expect(201);
        adminRegistrationId = response.body.data.registration.id;
        expect(response.body.data.registration.status).toBe("PAYMENT_PENDING");
        expect(await prisma.payment.count({ where: { registrationId: adminRegistrationId } })).toBe(0);
        expect(await prisma.badge.count({ where: { registrationId: adminRegistrationId } })).toBe(0);
    });

    it("actualiza un precio desde Configuración", async () => {
        const current = await prisma.package.findUniqueOrThrow({ where: { id: packageId } });
        const updated = await agent
            .patch(`/api/admin/badges/packages/${packageId}`)
            .set("x-csrf-token", csrf)
            .send({ price: 1234.5 })
            .expect(200);
        expect(updated.body.data.price).toBe(1234.5);

        await agent
            .patch(`/api/admin/badges/packages/${packageId}`)
            .set("x-csrf-token", csrf)
            .send({ price: Number(current.price) })
            .expect(200);
    });

    it("marca como pagado con monto y NIP, y genera el carnet", async () => {
        const authorization = await csrfPost("/api/admin/auth/confirm-action")
            .send({ pin: adminPin, action: "PAYMENT_OVERRIDE", resourceId: adminRegistrationId })
            .expect(200);
        const response = await agent
            .post(`/api/admin/registrations/${adminRegistrationId}/mark-paid`)
            .set("x-csrf-token", csrf)
            .set("x-action-authorization", authorization.body.data.token)
            .send({ amount: 1000, badgeStyle: "PINK" })
            .expect(200);
        expect(response.body.data.registration.status).toBe("CONFIRMED");
        const badge = await prisma.badge.findUniqueOrThrow({ where: { registrationId: adminRegistrationId } });
        expect(badge.style).toBe("PINK");
        expect(badge.qrToken).not.toContain("Participante");
        expect(JSON.stringify(response.body)).not.toContain(badge.qrToken);
    });

    it("exporta los registros en un libro de Excel", async () => {
        const response = await agent
            .get("/api/admin/registrations/export")
            .buffer(true)
            .parse(binaryParser)
            .expect(200);
        expect(response.headers["content-type"]).toContain("spreadsheetml.sheet");
        expect(response.body.subarray(0, 2).toString()).toBe("PK");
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
        const edited = await agent.patch(`/api/admin/registrations/${adminRegistrationId}`).set("x-csrf-token", csrf).set("x-action-authorization", token).send({ notes: "Editado con autorización", packageId: alternatePackageId }).expect(200);
        expect(edited.body.data.packageId).toBe(alternatePackageId);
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