import request from "supertest";
import ExcelJS from "exceljs";
import { beforeAll, afterAll, describe, expect, it } from "vitest";
import { app } from "../../src/app.js";
import { prisma } from "../../src/db/prisma.js";

const operator = request.agent(app);
let csrf = "";
let byteId = "";
let kiloId = "";
let megaId = "";
let historicalId = "";
let kiloRegistrationId = "";

async function authorization(id: string) {
    const response = await operator.post("/api/admin/auth/confirm-action").set("x-csrf-token", csrf)
        .send({ password: process.env.TEST_PAYMENT_PASSWORD, action: "EDIT_REGISTRATION", resourceId: id }).expect(200);
    return response.body.data.token as string;
}

async function edit(id: string, data: object) {
    return operator.patch(`/api/admin/registrations/${id}`).set("x-csrf-token", csrf)
        .set("x-action-authorization", await authorization(id)).send(data);
}

async function pay(id: string, data: object) {
    const auth = await operator.post("/api/admin/auth/confirm-action").set("x-csrf-token", csrf)
        .send({ password: process.env.TEST_PAYMENT_PASSWORD, action: "RECORD_PAYMENT", resourceId: id }).expect(200);
    return operator.post(`/api/admin/registrations/${id}/payments`).set("x-csrf-token", csrf)
        .set("x-action-authorization", auth.body.data.token).send(data);
}

beforeAll(async () => {
    const response = await operator.post("/api/admin/auth/login")
        .send({ identifier: "23330557", password: process.env.TEST_PAYMENT_PASSWORD }).expect(200);
    csrf = response.body.data.csrfToken;
    const packages = await prisma.package.findMany();
    byteId = packages.find((pkg) => pkg.slug === "byte")!.id;
    kiloId = packages.find((pkg) => pkg.slug === "kilobyte")!.id;
    megaId = packages.find((pkg) => pkg.slug === "megabyte")!.id;
});
afterAll(() => prisma.$disconnect());

describe("campos nuevos y conservación de datos", () => {
    it("exige NSS en registro público ITH y conserva ceros iniciales", async () => {
        const data = { packageId: megaId, firstName: "Prueba", lastName: "Seguro", phone: "+526621990101",
            email: "nss.release@proxy.test", isStudent: true, academicLevel: "UNIVERSITY", isITHStudent: true,
            controlNumber: "QA-NSS-101", career: "Ingeniería en Sistemas Computacionales", semester: 7, privacyConsent: true };
        const missing = await request(app).post("/api/public/registrations").send(data).expect(400);
        expect(missing.body.error.code).toBe("VALIDATION_ERROR");
        const created = await request(app).post("/api/public/registrations").send({ ...data, nss: "01234567890" }).expect(201);
        const row = await prisma.registration.findUniqueOrThrow({ where: { folio: created.body.data.folio } });
        expect(row.nss).toBe("01234567890");
        expect(JSON.stringify(created.body)).not.toContain("01234567890");
    });

    it("el operador crea ITH sin NSS y con talla opcional", async () => {
        const created = await operator.post("/api/admin/registrations").set("x-csrf-token", csrf)
            .send({ packageId: megaId, firstName: "Histórico", lastName: "Conservado", phone: "+526621990102",
                isStudent: true, academicLevel: "UNIVERSITY", isITHStudent: true, controlNumber: "QA-NSS-102",
                career: "Ingeniería en Sistemas Computacionales", semester: 7, shirtSize: "XS" }).expect(201);
        historicalId = created.body.data.registration.id;
        expect(created.body.data.registration.nss).toBeNull();
        await prisma.registration.update({ where: { id: historicalId }, data: {
            packagePriceSnapshot: "600.00", packageNameSnapshot: "MEGABYTE histórico",
            amountPaid: "600.00", financialStatus: "PAID", status: "CONFIRMED", confirmedAt: new Date("2026-09-20T12:00:00Z"),
        } });
        await prisma.badge.create({ data: { registrationId: historicalId, qrToken: "unchanged-historical-qr-token", style: "BLUE" } });
    });

    it("editar talla o NSS mantiene precio histórico, estado, fechas y carnet completos", async () => {
        const before = await prisma.registration.findUniqueOrThrow({ where: { id: historicalId } });
        const badgeBefore = await prisma.badge.findUniqueOrThrow({ where: { registrationId: historicalId } });
        const updated = await edit(historicalId, { shirtSize: "XL", nss: "00123456789" });
        expect(updated.status).toBe(200);
        const after = await prisma.registration.findUniqueOrThrow({ where: { id: historicalId } });
        expect(after.packagePriceSnapshot.equals(before.packagePriceSnapshot)).toBe(true);
        expect(after.packageNameSnapshot).toBe(before.packageNameSnapshot);
        expect(after.amountPaid.equals(before.amountPaid)).toBe(true);
        expect(after.financialStatus).toBe(before.financialStatus);
        expect(after.status).toBe(before.status);
        expect(after.confirmedAt).toEqual(before.confirmedAt);
        expect(after.folio).toBe(before.folio);
        expect(await prisma.badge.findUniqueOrThrow({ where: { registrationId: historicalId } })).toEqual(badgeBefore);
    });

    it("editar talla no reactiva un registro cancelado ni un carnet revocado", async () => {
        await prisma.registration.update({ where: { id: historicalId }, data: { status: "CANCELLED" } });
        await prisma.badge.update({ where: { registrationId: historicalId }, data: { status: "REVOKED" } });
        const badge = await prisma.badge.findUniqueOrThrow({ where: { registrationId: historicalId } });
        expect((await edit(historicalId, { shirtSize: null })).status).toBe(200);
        expect((await prisma.registration.findUniqueOrThrow({ where: { id: historicalId } })).status).toBe("CANCELLED");
        expect(await prisma.badge.findUniqueOrThrow({ where: { registrationId: historicalId } })).toEqual(badge);
    });

    it("exporta NSS como texto con ceros y la talla de camiseta", async () => {
        expect((await edit(historicalId, { shirtSize: "XXL" })).status).toBe(200);
        const response = await operator.get("/api/admin/registrations/export").buffer(true).parse((res, callback) => {
            const chunks: Buffer[] = [];
            res.on("data", (chunk: Buffer) => chunks.push(Buffer.from(chunk)));
            res.on("end", () => callback(null, Buffer.concat(chunks)));
            res.on("error", callback);
        }).expect(200);
        const workbook = new ExcelJS.Workbook();
        await workbook.xlsx.load(response.body);
        const sheet = workbook.worksheets[0]!;
        const headers = sheet.getRow(4).values as string[];
        const nssColumn = headers.indexOf("NSS");
        const shirtColumn = headers.indexOf("Talla de camiseta");
        let found = false;
        sheet.eachRow((row) => {
            if (row.getCell(nssColumn).value === "00123456789") {
                expect(row.getCell(shirtColumn).value).toBe("XXL");
                found = true;
            }
        });
        expect(found).toBe(true);
    });
});

describe("paquetes de preparatoria", () => {
    it("impide usar BYTE para universidad y crea KILOBYTE para preparatoria", async () => {
        const data = { firstName: "Prepa", lastName: "Prueba", phone: "+526621990103", isStudent: true,
            academicLevel: "UNIVERSITY", isITHStudent: false, institutionName: "Escuela QA" };
        const rejected = await operator.post("/api/admin/registrations").set("x-csrf-token", csrf)
            .send({ ...data, packageId: byteId }).expect(400);
        expect(rejected.body.error.code).toBe("HIGH_SCHOOL_PACKAGE_REQUIRED");
        const created = await operator.post("/api/admin/registrations").set("x-csrf-token", csrf)
            .send({ ...data, academicLevel: "HIGH_SCHOOL", packageId: kiloId }).expect(201);
        kiloRegistrationId = created.body.data.registration.id;
        expect(Number(created.body.data.registration.packagePriceSnapshot)).toBe(500);
    });

    it("admite un abono de $0.01 y exige liquidar antes de asignar un taller", async () => {
        const activity = await prisma.activity.findFirstOrThrow({ where: { type: "WORKSHOP", isActive: true } });
        const invalid = await pay(kiloRegistrationId, { amount: 1, targetStatus: "PARTIAL", badgeStyle: "BLUE", workshopId: activity.id });
        expect(invalid.status).toBe(400);
        expect(invalid.body.error.code).toBe("PAYMENT_REQUIRED_FOR_WORKSHOP");
        expect((await pay(kiloRegistrationId, { amount: 0.01, targetStatus: "PARTIAL", badgeStyle: "PURPLE" })).status).toBe(201);
        expect(await prisma.badge.count({ where: { registrationId: kiloRegistrationId } })).toBe(0);
    });

    it("KILOBYTE incluye un taller, acepta diseños actuales y rechaza visitas", async () => {
        const workshop = await prisma.activity.findFirstOrThrow({ where: { type: "WORKSHOP", isActive: true } });
        const visit = await prisma.activity.findFirstOrThrow({ where: { type: "VISIT", isActive: true } });
        expect((await pay(kiloRegistrationId, { amount: 499.99, targetStatus: "PAID", badgeStyle: "GREEN", workshopId: workshop.id })).status).toBe(201);
        const row = await prisma.registration.findUniqueOrThrow({ where: { id: kiloRegistrationId }, include: { badge: true } });
        expect(row.workshopId).toBe(workshop.id);
        expect(row.visitId).toBeNull();
        expect(row.badge?.style).toBe("GREEN");
        const invalid = await edit(kiloRegistrationId, { visitId: visit.id });
        expect(invalid.status).toBe(400);
        expect(invalid.body.error.code).toBe("ACTIVITY_NOT_INCLUDED");
    });

    it("rechaza un taller lleno sin modificar el pago ni la asignación anterior", async () => {
        const row = await prisma.registration.findUniqueOrThrow({ where: { id: kiloRegistrationId } });
        const full = await prisma.activity.create({ data: { eventId: row.eventId, type: "WORKSHOP", name: "Taller QA lleno", capacity: 1 } });
        await prisma.registration.update({ where: { id: historicalId }, data: { workshopId: full.id } });
        const invalid = await edit(kiloRegistrationId, { workshopId: full.id });
        expect(invalid.status).toBe(409);
        expect(invalid.body.error.code).toBe("ACTIVITY_FULL");
        const after = await prisma.registration.findUniqueOrThrow({ where: { id: kiloRegistrationId } });
        expect(after.workshopId).toBe(row.workshopId);
        expect(after.amountPaid.equals(row.amountPaid)).toBe(true);
    });
});
