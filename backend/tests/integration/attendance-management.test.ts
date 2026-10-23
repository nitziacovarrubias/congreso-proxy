import { createHash, randomUUID } from "node:crypto";
import bcrypt from "bcrypt";
import ExcelJS from "exceljs";
import type { AdminPermission, AdminRole, AttendanceType, BadgeStatus, Prisma } from "@prisma/client";
import request from "supertest";
import type { Response as HttpResponse } from "superagent";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { app } from "../../src/app.js";
import { prisma } from "../../src/db/prisma.js";

// Run through the existing ephemeral integration runner. Never select, activate,
// rename or otherwise alter the seeded event/accounts used by the other suites.
const root = "/api/admin/attendance-sessions";
const types = ["EVENT", "WORKSHOP", "VISIT"] as const;
const run = randomUUID();
const eventIds: string[] = [];
const ownedAdminIds: string[] = [];
let eventId: string;
let foreignEventId: string;
let packageId: string;
let foreignPackageId: string;
let workshopId: string;
let otherWorkshopId: string;
let visitId: string;
let otherVisitId: string;
let inactiveWorkshopId: string;
let foreignWorkshopId: string;
let adminPassword: string;
let attendancePassword: string;

type Actor = { agent: ReturnType<typeof request.agent>; csrf: string; id: string };
let admin: Actor;
let attendance: Actor;
let payment: Actor;
let managerOnly: Actor;
let scannerOnly: Actor;
let secondAdmin: Actor;
type Method = "get" | "post" | "patch" | "delete";

function call(actor: Actor, method: Method, path: string, body?: object, csrf = actor.csrf) {
  const test = actor.agent[method](path);
  if (csrf) test.set("x-csrf-token", csrf);
  return body === undefined ? test : test.send(body);
}

function error(response: HttpResponse, status: number, code: string) {
  expect(response.status).toBe(status);
  expect(response.body.error.code).toBe(code);
}

async function login(identifier: string, password: string): Promise<Actor> {
  const agent = request.agent(app);
  const response = await agent.post("/api/admin/auth/login").send({ identifier, password }).expect(200);
  expect(response.body.data.csrfToken).toEqual(expect.any(String));
  return { agent, csrf: response.body.data.csrfToken, id: response.body.data.user.id };
}

async function scopedActor(label: string, role: AdminRole, extraPermissions: AdminPermission[], password: string) {
  const username = `attendance-${label}-${run}`;
  const user = await prisma.adminUser.create({ data: {
    username, fullName: `Integration ${label}`, role, extraPermissions,
    passwordHash: await bcrypt.hash(password, 4),
  } });
  ownedAdminIds.push(user.id);
  return login(username, password);
}

function activityFor(type: AttendanceType) {
  return type === "WORKSHOP" ? workshopId : type === "VISIT" ? visitId : null;
}

function sessionBody(type: AttendanceType = "EVENT", changes: Record<string, unknown> = {}) {
  return { name: "Integration attendance", description: "Original description", type,
    activityId: activityFor(type), responsibleName: "Original responsible", ...changes };
}

async function session(type: AttendanceType = "EVENT", changes: Partial<Prisma.AttendanceSessionUncheckedCreateInput> = {}) {
  // POST intentionally uses getActiveEvent(); seed our own inactive-event sessions
  // directly, then exercise the actual HTTP routes/services for all operations.
  return prisma.attendanceSession.create({ data: {
    eventId, name: `Attendance ${type} ${randomUUID()}`, description: "Original description", type,
    activityId: activityFor(type), responsibleName: "Original responsible", createdByAdminId: attendance.id,
    ...changes,
  } });
}

async function participant(changes: Partial<Prisma.RegistrationUncheckedCreateInput> = {}, badgeStatus: BadgeStatus | null = "ACTIVE") {
  return prisma.registration.create({ data: {
    eventId, packageId, folio: `PX26-${randomUUID().replaceAll("-", "").slice(0, 10).toUpperCase()}`,
    firstName: "Ana María", lastName: "López", secondLastName: "García", phone: "+526620000099",
    financialStatus: "PAID", status: "CONFIRMED", source: "ADMIN", amountPaid: "600.00",
    packageNameSnapshot: "Heritage Package", packagePriceSnapshot: "600.00",
    confirmedAt: new Date("2026-09-01T12:00:00Z"), paymentOwnerAdminId: payment.id,
    workshopId, visitId, ...changes,
    ...(badgeStatus ? { badge: { create: { qrToken: `integration-qr-${randomUUID()}`, status: badgeStatus, style: "GREEN" } } } : {}),
  }, include: { badge: true } });
}
type Participant = Awaited<ReturnType<typeof participant>>;

function scan(id: string, person: Participant, actor = attendance) {
  return call(actor, "post", `${root}/${id}/scan`, { registrationId: person.id, source: "MANUAL" });
}

async function authorize(id: string, action = "DELETE_ATTENDANCE_SESSION", actor = admin, password = adminPassword) {
  const response = await call(actor, "post", "/api/admin/auth/confirm-action", { password, action, resourceId: id }).expect(200);
  return response.body.data.token as string;
}

function remove(id: string, token?: string, actor = admin) {
  const test = call(actor, "delete", `${root}/${id}`);
  return token ? test.set("x-action-authorization", token) : test;
}

function tokenHash(token: string) { return createHash("sha256").update(token).digest("hex"); }

function ledger(id: string) {
  return prisma.registration.findUniqueOrThrow({ where: { id }, include: {
    badge: true, payments: { orderBy: { id: "asc" } },
  } });
}

async function addPayments(id: string) {
  const original = await prisma.payment.create({ data: {
    registrationId: id, amount: "700.00", method: "CASH", status: "CONFIRMED", kind: "PAYMENT",
    confirmedByAdminId: payment.id, confirmedAt: new Date("2026-09-01T12:00:00Z"), reference: "Historical payment",
  } });
  await prisma.payment.createMany({ data: [
    { registrationId: id, amount: "-50.00", method: "CASH", status: "CONFIRMED", kind: "VOID",
      reversesPaymentId: original.id, reversalReason: "Historical correction", confirmedByAdminId: payment.id },
    { registrationId: id, amount: "-50.00", method: "CASH", status: "REFUNDED", kind: "REFUND",
      reversesPaymentId: original.id, reversalReason: "Historical refund", confirmedByAdminId: payment.id },
  ] });
}

function binaryParser(response: HttpResponse, callback: (error: Error | null, body?: Buffer) => void) {
  const chunks: Buffer[] = [];
  response.on("data", (chunk: Buffer) => chunks.push(Buffer.from(chunk)));
  response.on("end", () => callback(null, Buffer.concat(chunks)));
  response.on("error", callback);
}

beforeAll(async () => {
  expect(process.env.NODE_ENV, "Use the existing local integration runner, never production").toBe("test");
  for (const name of ["TEST_ADMIN_PASSWORD", "TEST_PAYMENT_PASSWORD", "TEST_ATTENDANCE_PASSWORD", "ATTENDANCE_OPERATOR_EMAIL"]) {
    if (!process.env[name]) throw new Error(`Missing integration environment variable: ${name}`);
  }
  adminPassword = process.env.TEST_ADMIN_PASSWORD!;
  attendancePassword = process.env.TEST_ATTENDANCE_PASSWORD!;
  admin = await login(process.env.ADMIN_SEED_EMAIL || "admin@proxy.com", adminPassword);
  attendance = await login(process.env.ATTENDANCE_OPERATOR_EMAIL!, attendancePassword);
  payment = await login("23330557", process.env.TEST_PAYMENT_PASSWORD!);
  managerOnly = await scopedActor("manager", "PAYMENT_OPERATOR", ["ATTENDANCE_MANAGE"], attendancePassword);
  scannerOnly = await scopedActor("scanner", "PAYMENT_OPERATOR", ["SCANNER_USE"], attendancePassword);
  secondAdmin = await scopedActor("second-admin", "SUPER_ADMIN", [], adminPassword);
  for (const label of ["local", "foreign"]) {
    const event = await prisma.event.create({ data: {
      name: `Attendance integration ${label} ${run}`, edition: run, isActive: false, registrationOpen: false,
      startDate: new Date("2099-01-01T12:00:00Z"), endDate: new Date("2099-01-03T12:00:00Z"), location: "Integration only",
    } });
    eventIds.push(event.id);
  }
  [eventId, foreignEventId] = eventIds as [string, string];
  for (const id of eventIds) {
    const pkg = await prisma.package.create({ data: {
      eventId: id, name: "Current Package", slug: "attendance-integration", price: "999.00", color: "#123456",
    } });
    if (id === eventId) packageId = pkg.id; else foreignPackageId = pkg.id;
  }
  const activity = (type: "WORKSHOP" | "VISIT", name: string, extra: object = {}) => prisma.activity.create({
    data: { eventId, type, name, capacity: 100, ...extra },
  });
  workshopId = (await activity("WORKSHOP", "Assigned workshop")).id;
  otherWorkshopId = (await activity("WORKSHOP", "Other workshop")).id;
  visitId = (await activity("VISIT", "Assigned visit")).id;
  otherVisitId = (await activity("VISIT", "Other visit")).id;
  inactiveWorkshopId = (await activity("WORKSHOP", "Inactive workshop", { isActive: false })).id;
  foreignWorkshopId = (await activity("WORKSHOP", "Foreign workshop", { eventId: foreignEventId })).id;
});

afterAll(async () => {
  try {
    // Close owned sessions first, even if later cleanup fails: system.test.ts
    // counts OPEN sessions globally. Never touch another suite's sessions.
    await prisma.attendanceSession.updateMany({
      where: { eventId: { in: eventIds }, status: "OPEN" },
      data: { status: "CLOSED", endedAt: new Date() },
    });
    // Resolve exact owned IDs before FK-ordered cleanup, including partial setup.
    const sessions = await prisma.attendanceSession.findMany({ where: { eventId: { in: eventIds } }, select: { id: true } });
    const registrations = await prisma.registration.findMany({ where: { eventId: { in: eventIds } }, select: { id: true } });
    const sessionIds = sessions.map(({ id }) => id);
    const registrationIds = registrations.map(({ id }) => id);
    const records = await prisma.attendanceRecord.findMany({ where: { attendanceSessionId: { in: sessionIds } }, select: { id: true } });
    const entityIds = [...sessionIds, ...registrationIds, ...records.map(({ id }) => id), ...ownedAdminIds];
    await prisma.$transaction([
      prisma.auditLog.deleteMany({ where: { OR: [{ entityId: { in: entityIds } }, { adminId: { in: ownedAdminIds } }] } }),
      prisma.actionAuthorization.deleteMany({ where: { resourceId: { in: entityIds } } }),
      prisma.attendanceRecord.deleteMany({ where: { attendanceSessionId: { in: sessionIds } } }),
      prisma.payment.deleteMany({ where: { registrationId: { in: registrationIds }, kind: { in: ["VOID", "REFUND"] } } }),
      prisma.payment.deleteMany({ where: { registrationId: { in: registrationIds } } }),
      prisma.badge.deleteMany({ where: { registrationId: { in: registrationIds } } }),
      prisma.registration.deleteMany({ where: { id: { in: registrationIds } } }),
      prisma.attendanceSession.deleteMany({ where: { id: { in: sessionIds } } }),
      prisma.activity.deleteMany({ where: { eventId: { in: eventIds } } }),
      prisma.package.deleteMany({ where: { eventId: { in: eventIds } } }),
      prisma.event.deleteMany({ where: { id: { in: eventIds } } }),
      prisma.adminUser.deleteMany({ where: { id: { in: ownedAdminIds } } }),
    ]);
  } finally {
    await prisma.$disconnect();
  }
});

describe("attendance authorization and CSRF", () => {
  it("requires authentication and ATTENDANCE_MANAGE on every attendance endpoint", async () => {
    const current = await session();
    const endpoints: [Method, string, object?][] = [
      ["get", root], ["get", `${root}/${current.id}`], ["get", `${root}/${current.id}/records`],
      ["get", `${root}/${current.id}/export`], ["get", `${root}/${current.id}/participants?q=Ana`],
      ["post", root, sessionBody()], ["patch", `${root}/${current.id}`, sessionBody()],
      ["post", `${root}/${current.id}/scan`, { registrationId: "unknown", source: "MANUAL" }],
      ["post", `${root}/${current.id}/close`], ["delete", `${root}/${current.id}`],
    ];
    for (const [method, path, body] of endpoints) {
      const anonymous = request(app)[method](path);
      error(await (body ? anonymous.send(body) : anonymous), 401, "AUTH_REQUIRED");
      error(await call(payment, method, path, body), 403, "PERMISSION_DENIED");
      error(await call(scannerOnly, method, path, body), 403, "PERMISSION_DENIED");
    }
    expect(await prisma.attendanceSession.findUniqueOrThrow({ where: { id: current.id } })).toEqual(current);
  });

  it("requires SCANNER_USE in addition to management, without preventing manager reads/edits/close", async () => {
    const current = await session();
    const person = await participant();
    for (const suffix of ["", `/${current.id}`, `/${current.id}/records`, `/${current.id}/export`]) {
      await managerOnly.agent.get(`${root}${suffix}`).expect(200);
    }
    error(await managerOnly.agent.get(`${root}/${current.id}/participants`).query({ q: "Ana" }), 403, "PERMISSION_DENIED");
    error(await scan(current.id, person, managerOnly), 403, "PERMISSION_DENIED");
    await call(managerOnly, "patch", `${root}/${current.id}`, sessionBody()).expect(200);
    await call(managerOnly, "post", `${root}/${current.id}/close`).expect(200);
    expect(await prisma.attendanceRecord.count({ where: { attendanceSessionId: current.id } })).toBe(0);
  });

  it.each(["", "mismatched-csrf-token"])("rejects missing/invalid CSRF (%j) on every mutation before any writes", async (csrf) => {
    const current = await session();
    const person = await participant();
    const token = await authorize(current.id);
    const endpoints: [Method, string, object?][] = [
      ["post", root, sessionBody()], ["patch", `${root}/${current.id}`, sessionBody()],
      ["post", `${root}/${current.id}/scan`, { registrationId: person.id, source: "MANUAL" }],
      ["post", `${root}/${current.id}/close`], ["delete", `${root}/${current.id}`],
      ["post", "/api/admin/auth/confirm-action", { password: adminPassword, action: "DELETE_ATTENDANCE_SESSION", resourceId: current.id }],
    ];
    for (const [method, path, body] of endpoints) {
      error(await call(admin, method, path, body, csrf).set("x-action-authorization", token),
        403, csrf ? "CSRF_INVALID" : "CSRF_REQUIRED");
    }
    expect(await prisma.attendanceSession.findUniqueOrThrow({ where: { id: current.id } })).toEqual(current);
    expect(await prisma.attendanceRecord.count({ where: { attendanceSessionId: current.id } })).toBe(0);
    expect((await prisma.actionAuthorization.findUniqueOrThrow({ where: { tokenHash: tokenHash(token) } })).usedAt).toBeNull();
    expect(await prisma.auditLog.count({ where: { entityId: current.id } })).toBe(0);
  });
});

describe("full-schema session editing", () => {
  it.each(types)("updates %s metadata after attendance, preserving historical/QR/payment data and auditing before/after", async (type) => {
    const current = await session(type);
    const person = await participant();
    await addPayments(person.id);
    await scan(current.id, person).expect(201);
    const before = await ledger(person.id);
    const recordBefore = await prisma.attendanceRecord.findMany({ where: { attendanceSessionId: current.id } });
    const response = await call(attendance, "patch", `${root}/${current.id}`, sessionBody(type, {
      name: "  Updated attendance  ", description: "  Updated description  ", responsibleName: "  New responsible  ",
    })).expect(200);
    expect(response.body.data).toMatchObject({ name: "Updated attendance", description: "Updated description",
      responsibleName: "New responsible", type, activityId: activityFor(type), _count: { records: 1 } });
    const after = await prisma.attendanceSession.findUniqueOrThrow({ where: { id: current.id } });
    expect(after).toMatchObject({ eventId: current.eventId, startedAt: current.startedAt, createdAt: current.createdAt,
      status: current.status, endedAt: current.endedAt, createdByAdminId: current.createdByAdminId,
      closedByAdminId: current.closedByAdminId, deletedAt: null });
    expect(await ledger(person.id)).toEqual(before);
    expect(await prisma.attendanceRecord.findMany({ where: { attendanceSessionId: current.id } })).toEqual(recordBefore);
    const audits = await prisma.auditLog.findMany({ where: { entityId: current.id, action: "ATTENDANCE_SESSION_UPDATED" } });
    expect(audits).toHaveLength(1);
    expect(audits[0]).toMatchObject({ adminId: attendance.id, entityType: "AttendanceSession", metadata: {
      before: { name: current.name, description: current.description, responsibleName: current.responsibleName, type, activityId: activityFor(type) },
      after: { name: "Updated attendance", description: "Updated description", responsibleName: "New responsible", type, activityId: activityFor(type) },
    } });
  });

  it("requires the full schema rather than treating PATCH as a partial edit", async () => {
    const current = await session();
    const invalid = [
      { name: "Only a name" }, sessionBody("EVENT", { name: "ab" }), sessionBody("EVENT", { name: "x".repeat(121) }),
      sessionBody("EVENT", { description: "x".repeat(501) }), sessionBody("EVENT", { responsibleName: " " }),
      sessionBody("EVENT", { responsibleName: "x".repeat(121) }), sessionBody("EVENT", { type: "CONFERENCE" }),
      sessionBody("EVENT", { activityId: "" }),
    ];
    for (const body of invalid) error(await call(attendance, "patch", `${root}/${current.id}`, body), 400, "VALIDATION_ERROR");
    expect(await prisma.attendanceSession.findUniqueOrThrow({ where: { id: current.id } })).toEqual(current);
    expect(await prisma.auditLog.count({ where: { entityId: current.id } })).toBe(0);
  });

  it("allows type/activity changes before records and clears EVENT activity/blank descriptions", async () => {
    const current = await session();
    const changes: [AttendanceType, string | null][] = [
      ["WORKSHOP", workshopId], ["WORKSHOP", otherWorkshopId], ["VISIT", visitId], ["VISIT", otherVisitId], ["EVENT", workshopId],
    ];
    for (const [type, activityId] of changes) {
      const response = await call(attendance, "patch", `${root}/${current.id}`, sessionBody(type, { activityId, description: "  " })).expect(200);
      expect(response.body.data).toMatchObject({ type, activityId: type === "EVENT" ? null : activityId, description: null });
    }
    await call(attendance, "patch", `${root}/${current.id}`, { name: "No description", type: "EVENT", responsibleName: "Staff" }).expect(200);
    expect((await prisma.attendanceSession.findUniqueOrThrow({ where: { id: current.id } })).description).toBeNull();
    expect(await prisma.auditLog.count({ where: { entityId: current.id, action: "ATTENDANCE_SESSION_UPDATED" } })).toBe(6);
  });

  it("rejects missing, wrong-type, foreign, unknown and newly inactive activities atomically", async () => {
    const current = await session();
    const invalid: [AttendanceType, string | null | undefined, string][] = [
      ["WORKSHOP", null, "ACTIVITY_REQUIRED"], ["VISIT", undefined, "ACTIVITY_REQUIRED"],
      ["WORKSHOP", visitId, "INVALID_ACTIVITY"], ["VISIT", workshopId, "INVALID_ACTIVITY"],
      ["WORKSHOP", foreignWorkshopId, "INVALID_ACTIVITY"], ["WORKSHOP", inactiveWorkshopId, "INVALID_ACTIVITY"],
      ["WORKSHOP", "nonexistent-activity", "INVALID_ACTIVITY"],
    ];
    for (const [type, activityId, code] of invalid) {
      error(await call(attendance, "patch", `${root}/${current.id}`, sessionBody(type, { activityId })), 400, code);
    }
    expect(await prisma.attendanceSession.findUniqueOrThrow({ where: { id: current.id } })).toEqual(current);
    expect(await prisma.auditLog.count({ where: { entityId: current.id } })).toBe(0);
  });

  it("permits metadata correction on a closed session retaining its now-inactive activity and closure", async () => {
    const current = await session("WORKSHOP", { activityId: inactiveWorkshopId });
    await call(attendance, "post", `${root}/${current.id}/close`).expect(200);
    const closed = await prisma.attendanceSession.findUniqueOrThrow({ where: { id: current.id } });
    await call(attendance, "patch", `${root}/${current.id}`, sessionBody("WORKSHOP", { activityId: inactiveWorkshopId, description: null })).expect(200);
    expect(await prisma.attendanceSession.findUniqueOrThrow({ where: { id: current.id } })).toMatchObject({
      status: "CLOSED", endedAt: closed.endedAt, closedByAdminId: closed.closedByAdminId, activityId: inactiveWorkshopId, description: null,
    });
  });

  it.each(types)("locks %s type/activity after the first record without changing session or audit", async (type) => {
    const current = await session(type);
    const person = await participant();
    await scan(current.id, person).expect(201);
    const attempts = [sessionBody(type === "EVENT" ? "WORKSHOP" : "EVENT")];
    if (type !== "EVENT") attempts.push(sessionBody(type, { activityId: type === "WORKSHOP" ? otherWorkshopId : otherVisitId }));
    for (const body of attempts) error(await call(attendance, "patch", `${root}/${current.id}`, body), 409, "ATTENDANCE_ACTIVITY_LOCKED");
    expect(await prisma.attendanceSession.findUniqueOrThrow({ where: { id: current.id } })).toEqual(current);
    expect(await prisma.attendanceRecord.count({ where: { attendanceSessionId: current.id } })).toBe(1);
    expect(await prisma.auditLog.count({ where: { entityId: current.id } })).toBe(0);
  });
});

describe.each(types)("%s participant selection and manual scanning", (type) => {
  it("returns only paid, undeleted, active-badge participants from the session event and assigned activity", async () => {
    const current = await session(type);
    const name = `Eligibility${randomUUID()}`;
    const eligible = await participant({ firstName: name });
    const eventOnly = await participant({ firstName: name, workshopId: null, visitId: null });
    await participant({ firstName: name, financialStatus: "UNPAID" });
    await participant({ firstName: name, financialStatus: "PARTIAL" });
    await participant({ firstName: name, deletedAt: new Date() });
    await participant({ firstName: name }, "REVOKED");
    await participant({ firstName: name }, null);
    await participant({ firstName: name, eventId: foreignEventId, packageId: foreignPackageId, workshopId: null, visitId: null });
    const other = await participant({ firstName: name, workshopId: otherWorkshopId, visitId: otherVisitId });
    const response = await attendance.agent.get(`${root}/${current.id}/participants`).query({ q: name }).expect(200);
    const expected = type === "EVENT" ? [eligible.id, eventOnly.id, other.id] : [eligible.id];
    expect(response.body.data.hasMore).toBe(false);
    expect(response.body.data.items.map((item: { id: string }) => item.id).sort()).toEqual(expected.sort());
    expect(response.body.data.items.find((item: { id: string }) => item.id === eligible.id)).toEqual({
      id: eligible.id, folio: eligible.folio, fullName: `${name} López García`, package: "Heritage Package", alreadyRegistered: false,
    });
    expect(JSON.stringify(response.body)).not.toContain(eligible.badge!.qrToken);
    expect(response.body.data.items[0]).not.toHaveProperty("phone");
    expect(await prisma.attendanceRecord.count({ where: { attendanceSessionId: current.id } })).toBe(0);
    await scan(current.id, eligible).expect(201);
    const again = await attendance.agent.get(`${root}/${current.id}/participants`).query({ q: name }).expect(200);
    expect(again.body.data.items.find((item: { id: string }) => item.id === eligible.id).alreadyRegistered).toBe(true);
  });

  it("registers a name selection as MANUAL and is idempotent across registrationId, QR and case-insensitive folio", async () => {
    const current = await session(type);
    const person = await participant();
    const first = await scan(current.id, person).expect(201);
    expect(first.body.data).toMatchObject({ status: "REGISTERED", participant: {
      id: person.id, folio: person.folio, fullName: "Ana María López García", package: "Heritage Package",
    } });
    const payloads = [
      { registrationId: person.id, source: "MANUAL" }, { qrToken: person.badge!.qrToken, source: "QR_CAMERA" },
      { folio: person.folio.toLowerCase(), source: "MANUAL" },
    ];
    for (const body of payloads) {
      const duplicate = await call(attendance, "post", `${root}/${current.id}/scan`, body).expect(200);
      expect(duplicate.body.data).toMatchObject({ status: "ALREADY_REGISTERED", participant: first.body.data.participant, scannedAt: first.body.data.scannedAt });
    }
    const records = await prisma.attendanceRecord.findMany({ where: { attendanceSessionId: current.id } });
    expect(records).toHaveLength(1);
    expect(records[0]).toMatchObject({ registrationId: person.id, badgeId: person.badge!.id, source: "MANUAL", scannedByAdminId: attendance.id });
    const audits = await prisma.auditLog.findMany({ where: { entityId: records[0]!.id, action: "ATTENDANCE_RECORDED" } });
    expect(audits).toHaveLength(1);
    expect(audits[0]).toMatchObject({ adminId: attendance.id, metadata: { sessionId: current.id, registrationId: person.id, source: "MANUAL" } });
    const independent = await session(type);
    await scan(independent.id, person).expect(201);
  });

  it("supports new QR/default-source and folio/manual scans without changing credentials or payment data", async () => {
    const current = await session(type);
    for (const mode of ["qr", "folio"]) {
      const person = await participant();
      const before = await ledger(person.id);
      const body = mode === "qr" ? { qrToken: person.badge!.qrToken } : { folio: person.folio.toLowerCase(), source: "MANUAL" };
      await call(attendance, "post", `${root}/${current.id}/scan`, body).expect(201);
      const record = await prisma.attendanceRecord.findUniqueOrThrow({ where: {
        attendanceSessionId_registrationId: { attendanceSessionId: current.id, registrationId: person.id },
      } });
      expect(record.source).toBe(mode === "qr" ? "QR_CAMERA" : "MANUAL");
      expect(await ledger(person.id)).toEqual(before);
    }
  });

  it("does not trust a directly submitted registrationId or a formerly eligible search result", async () => {
    const current = await session(type);
    const scenarios: [Partial<Prisma.RegistrationUncheckedUpdateInput>, BadgeStatus | null, number, string][] = [
      [{ financialStatus: "UNPAID" }, null, 403, "REGISTRATION_NOT_CONFIRMED"],
      [{ financialStatus: "PARTIAL" }, null, 403, "REGISTRATION_NOT_CONFIRMED"],
      [{ deletedAt: new Date() }, null, 403, "REGISTRATION_NOT_CONFIRMED"],
      [{}, "REVOKED", 403, "BADGE_REVOKED"],
      [{ eventId: foreignEventId, packageId: foreignPackageId }, null, 403, "EVENT_ACCESS_DENIED"],
    ];
    if (type !== "EVENT") {
      scenarios.push([{ [type === "WORKSHOP" ? "workshopId" : "visitId"]: type === "WORKSHOP" ? otherWorkshopId : otherVisitId }, null, 403, "ACTIVITY_ACCESS_DENIED"]);
      scenarios.push([{ [type === "WORKSHOP" ? "workshopId" : "visitId"]: null }, null, 403, "ACTIVITY_ACCESS_DENIED"]);
    }
    for (const [change, badgeStatus, status, code] of scenarios) {
      const person = await participant({ firstName: `Stale${randomUUID()}` });
      const found = await attendance.agent.get(`${root}/${current.id}/participants`).query({ q: person.folio }).expect(200);
      expect(found.body.data.items.map((item: { id: string }) => item.id)).toEqual([person.id]);
      await prisma.registration.update({ where: { id: person.id }, data: change });
      if (badgeStatus) await prisma.badge.update({ where: { registrationId: person.id }, data: { status: badgeStatus } });
      // All selectors must run the same eligibility checks, not just name search.
      for (const body of [{ registrationId: person.id, source: "MANUAL" },
        { folio: person.folio, source: "MANUAL" }, { qrToken: person.badge!.qrToken }]) {
        error(await call(attendance, "post", `${root}/${current.id}/scan`, body), status, code);
      }
    }
    const noBadge = await participant({}, null);
    error(await scan(current.id, noBadge), 404, "QR_NOT_FOUND");
    error(await call(attendance, "post", `${root}/${current.id}/scan`, { registrationId: randomUUID(), source: "MANUAL" }), 404, "QR_NOT_FOUND");
    expect(await prisma.attendanceRecord.count({ where: { attendanceSessionId: current.id } })).toBe(0);
  });

  it("rejects search and every scan selector after close, including an otherwise idempotent duplicate", async () => {
    const current = await session(type);
    const person = await participant();
    await scan(current.id, person).expect(201);
    await call(attendance, "post", `${root}/${current.id}/close`).expect(200);
    error(await attendance.agent.get(`${root}/${current.id}/participants`).query({ q: person.folio }), 409, "ATTENDANCE_CLOSED");
    for (const body of [{ registrationId: person.id, source: "MANUAL" }, { folio: person.folio, source: "MANUAL" }, { qrToken: person.badge!.qrToken }]) {
      error(await call(attendance, "post", `${root}/${current.id}/scan`, body), 409, "ATTENDANCE_CLOSED");
    }
    await attendance.agent.get(`${root}/${current.id}`).expect(200);
    await attendance.agent.get(`${root}/${current.id}/records`).expect(200);
    await attendance.agent.get(`${root}/${current.id}/export`).expect(200);
    error(await call(attendance, "post", `${root}/${current.id}/close`), 409, "ATTENDANCE_NOT_OPEN");
    expect(await prisma.attendanceRecord.count({ where: { attendanceSessionId: current.id } })).toBe(1);
  });
});

describe("search limits, record pagination and scan validation", () => {
  it("requires two trimmed search characters, caps at 20, reports hasMore, and orders consistently", async () => {
    const current = await session();
    const prefix = `Limit${randomUUID()}`;
    const people: Participant[] = [];
    for (let index = 20; index >= 0; index--) people.push(await participant({ firstName: `${prefix}${String(index).padStart(2, "0")}` }));
    for (const q of [undefined, "", " ", "A", " A "]) {
      const response = await attendance.agent.get(`${root}/${current.id}/participants`).query(q === undefined ? {} : { q }).expect(200);
      expect(response.body.data).toEqual({ items: [], hasMore: false });
    }
    const search = () => attendance.agent.get(`${root}/${current.id}/participants`).query({ q: prefix }).expect(200);
    const first = await search();
    expect(first.body.data.items).toHaveLength(20);
    expect(first.body.data.hasMore).toBe(true);
    const expected = [...people].sort((a, b) => a.firstName.localeCompare(b.firstName)).slice(0, 20).map(({ id }) => id);
    expect(first.body.data.items.map((item: { id: string }) => item.id)).toEqual(expected);
    expect((await search()).body.data).toEqual(first.body.data);
    await prisma.registration.update({ where: { id: people[0]!.id }, data: { financialStatus: "PARTIAL" } });
    const exactLimit = await search();
    expect(exactLimit.body.data.items).toHaveLength(20);
    expect(exactLimit.body.data.hasMore).toBe(false);
    error(await attendance.agent.get(`${root}/${current.id}/participants`).query({ q: "x".repeat(121) }), 400, "VALIDATION_ERROR");
  });

  it("matches all case-insensitive words across name, second surname, folio and historical package", async () => {
    const current = await session();
    const marker = randomUUID();
    const person = await participant({ firstName: `Ana María ${marker}` });
    await participant({ firstName: `Ana María ${marker}`, lastName: "Different", secondLastName: null });
    for (const q of [`  mArÍa   lÓpEZ  gArCÍa ${marker}  `, `${person.folio.toLowerCase()} HERITAGE`, `García Ana Package ${marker}`]) {
      const response = await attendance.agent.get(`${root}/${current.id}/participants`).query({ q }).expect(200);
      expect(response.body.data.items.map((item: { id: string }) => item.id)).toEqual([person.id]);
    }
    const none = await attendance.agent.get(`${root}/${current.id}/participants`).query({ q: "Ana impossibleword" }).expect(200);
    expect(none.body.data).toEqual({ items: [], hasMore: false });
  });

  it("paginates filtered records with stable tie ordering, correct totals and matching multiword search", async () => {
    const current = await session();
    const people: Participant[] = [];
    for (let index = 0; index < 5; index++) {
      const person = await participant({ firstName: "Record Ana", lastName: "López", secondLastName: "Rivera" });
      people.push(person);
      await scan(current.id, person).expect(201);
    }
    await scan(current.id, await participant({ firstName: "Record Decoy", lastName: "Other", secondLastName: null })).expect(201);
    await prisma.attendanceRecord.updateMany({ where: { attendanceSessionId: current.id }, data: { scannedAt: new Date("2026-10-01T12:00:00Z") } });
    const query = { q: "  rEcOrD  lÓpEZ  rIvErA HERITAGE ", pageSize: 2 };
    const expected = await prisma.attendanceRecord.findMany({ where: {
      attendanceSessionId: current.id, registrationId: { in: people.map(({ id }) => id) },
    }, orderBy: [{ scannedAt: "desc" }, { id: "desc" }] });
    const ids: string[] = [];
    for (let page = 1; page <= 3; page++) {
      const response = await attendance.agent.get(`${root}/${current.id}/records`).query({ ...query, page }).expect(200);
      expect(response.body.data.pagination).toEqual({ page, pageSize: 2, total: 5, totalPages: 3 });
      expect(response.body.data.items).toHaveLength(page === 3 ? 1 : 2);
      ids.push(...response.body.data.items.map((item: { id: string }) => item.id));
    }
    expect(ids).toEqual(expected.map(({ id }) => id));
    expect(new Set(ids).size).toBe(5);
    const beyond = await attendance.agent.get(`${root}/${current.id}/records`).query({ ...query, page: 4 }).expect(200);
    expect(beyond.body.data.items).toEqual([]);
    expect(beyond.body.data.pagination.total).toBe(5);
    const folio = await attendance.agent.get(`${root}/${current.id}/records`).query({ q: `${people[0]!.folio.toLowerCase()} Rivera` }).expect(200);
    expect(folio.body.data.items.map((item: { registrationId: string }) => item.registrationId)).toEqual([people[0]!.id]);
    const all = await attendance.agent.get(`${root}/${current.id}/records`).expect(200);
    expect(all.body.data.pagination).toEqual({ page: 1, pageSize: 20, total: 6, totalPages: 1 });
    const empty = await attendance.agent.get(`${root}/${current.id}/records`).query({ q: "NoSuchParticipant" }).expect(200);
    expect(empty.body.data).toEqual({ items: [], pagination: { page: 1, pageSize: 20, total: 0, totalPages: 0 } });
    for (const query of [{ page: 0 }, { page: -1 }, { page: 1.5 }, { page: "bad" }, { pageSize: 0 }, { pageSize: 101 }, { q: "x".repeat(121) }]) {
      error(await attendance.agent.get(`${root}/${current.id}/records`).query(query), 400, "VALIDATION_ERROR");
    }
  });

  it("accepts exactly one selector and requires MANUAL for folio/name submission", async () => {
    const current = await session();
    const person = await participant();
    const qrToken = person.badge!.qrToken;
    const folio = person.folio;
    const registrationId = person.id;
    const invalid = [
      {}, { source: "MANUAL" }, { qrToken, folio, source: "MANUAL" }, { qrToken, registrationId, source: "MANUAL" },
      { folio, registrationId, source: "MANUAL" }, { qrToken, folio, registrationId, source: "MANUAL" },
      { registrationId }, { registrationId, source: "QR_CAMERA" }, { folio }, { folio, source: "QR_CAMERA" },
      { registrationId: " ", source: "MANUAL" }, { registrationId: "x".repeat(101), source: "MANUAL" },
      { qrToken: "short" }, { qrToken: "x".repeat(501) }, { folio: "PX26-not-a-folio", source: "MANUAL" },
      { qrToken, source: "NAME" },
    ];
    for (const body of invalid) error(await call(attendance, "post", `${root}/${current.id}/scan`, body), 400, "VALIDATION_ERROR");
    expect(await prisma.attendanceRecord.count({ where: { attendanceSessionId: current.id } })).toBe(0);
    error(await call(attendance, "post", `${root}/${current.id}/scan`, { qrToken: `unknown-qr-${randomUUID()}` }), 404, "QR_NOT_FOUND");
    error(await call(attendance, "post", `${root}/${current.id}/scan`, { folio: "PX26-0000000000", source: "MANUAL" }), 404, "QR_NOT_FOUND");
  });

  it("keeps simultaneous duplicate submissions idempotent with exactly one record and audit", async () => {
    const current = await session();
    const person = await participant();
    const responses = await Promise.all([scan(current.id, person), scan(current.id, person)]);
    expect(responses.map(({ status }) => status).sort()).toEqual([200, 201]);
    expect(responses.map(({ body }) => body.data.status).sort()).toEqual(["ALREADY_REGISTERED", "REGISTERED"]);
    expect(responses[0]!.body.data.scannedAt).toBe(responses[1]!.body.data.scannedAt);
    const records = await prisma.attendanceRecord.findMany({ where: { attendanceSessionId: current.id } });
    expect(records).toHaveLength(1);
    expect(await prisma.auditLog.count({ where: { action: "ATTENDANCE_RECORDED", entityId: records[0]!.id } })).toBe(1);
  });

  it("exports manual record identity, historical package and source as an actual workbook", async () => {
    const current = await session();
    const person = await participant();
    await scan(current.id, person).expect(201);
    const response = await attendance.agent.get(`${root}/${current.id}/export`).buffer(true).parse(binaryParser).expect(200);
    expect(response.headers["content-type"]).toContain("spreadsheetml.sheet");
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(response.body);
    const sheet = workbook.worksheets[0]!;
    const headers = sheet.getRow(4).values as string[];
    const rows: ExcelJS.Row[] = [];
    sheet.eachRow((row) => { if (row.getCell(headers.indexOf("Folio")).value === person.folio) rows.push(row); });
    expect(rows).toHaveLength(1);
    expect(rows[0]!.getCell(headers.indexOf("Participante")).value).toBe("Ana María López García");
    expect(rows[0]!.getCell(headers.indexOf("Paquete")).value).toBe("Heritage Package");
    expect(rows[0]!.getCell(headers.indexOf("Registro")).value).toBe("Manual");
    expect(rows[0]!.getCell(headers.indexOf("Fecha y hora")).value).toBeInstanceOf(Date);
  });
});

describe("protected, history-preserving soft deletion", () => {
  it("limits both password confirmation and DELETE to SUPER_ADMIN, even for attendance managers", async () => {
    const current = await session();
    const token = await authorize(current.id);
    for (const actor of [attendance, managerOnly]) {
      error(await call(actor, "post", "/api/admin/auth/confirm-action", {
        password: attendancePassword, action: "DELETE_ATTENDANCE_SESSION", resourceId: current.id,
      }), 403, "PERMISSION_DENIED");
      error(await remove(current.id, undefined, actor), 403, "PERMISSION_DENIED");
      error(await remove(current.id, token, actor), 403, "PERMISSION_DENIED");
    }
    expect(await prisma.attendanceSession.findUniqueOrThrow({ where: { id: current.id } })).toEqual(current);
    expect((await prisma.actionAuthorization.findUniqueOrThrow({ where: { tokenHash: tokenHash(token) } })).usedAt).toBeNull();
  });

  it("requires the correct password and resource/action/admin-bound, unexpired, unused authorization header", async () => {
    const current = await session();
    const other = await session();
    error(await call(admin, "post", "/api/admin/auth/confirm-action", {
      password: `wrong-${randomUUID()}`, action: "DELETE_ATTENDANCE_SESSION", resourceId: current.id,
    }), 401, "INVALID_PASSWORD");
    error(await remove(current.id), 403, "ACTION_AUTHORIZATION_REQUIRED");
    error(await call(admin, "delete", `${root}/${current.id}`, { password: adminPassword }), 403, "ACTION_AUTHORIZATION_REQUIRED");
    error(await remove(current.id, `forged-${randomUUID()}`), 403, "ACTION_AUTHORIZATION_INVALID");
    const wrongResource = await authorize(other.id);
    const wrongAction = await authorize(current.id, "EDIT_REGISTRATION");
    const wrongAdmin = await authorize(current.id, "DELETE_ATTENDANCE_SESSION", secondAdmin);
    const expired = await authorize(current.id);
    const used = await authorize(current.id);
    await prisma.actionAuthorization.update({ where: { tokenHash: tokenHash(expired) }, data: { expiresAt: new Date(Date.now() - 1000) } });
    await prisma.actionAuthorization.update({ where: { tokenHash: tokenHash(used) }, data: { usedAt: new Date() } });
    for (const token of [wrongResource, wrongAction, wrongAdmin, expired, used]) {
      error(await remove(current.id, token), 403, "ACTION_AUTHORIZATION_INVALID");
    }
    for (const token of [wrongResource, wrongAction, wrongAdmin, expired]) {
      expect((await prisma.actionAuthorization.findUniqueOrThrow({ where: { tokenHash: tokenHash(token) } })).usedAt).toBeNull();
    }
    expect(await prisma.attendanceSession.findUniqueOrThrow({ where: { id: current.id } })).toEqual(current);
    expect(await prisma.auditLog.count({ where: { entityId: current.id, action: "ATTENDANCE_SESSION_DELETED" } })).toBe(0);
    // A failed resource match must not consume an otherwise valid authorization.
    await remove(other.id, wrongResource).expect(200);
    error(await remove(current.id, wrongResource), 403, "ACTION_AUTHORIZATION_INVALID");
  });

  it.each(types)("soft-deletes an open %s session, preserves all history/QR/ledger/audits and hides every access path", async (type) => {
    const current = await session(type);
    const visible = await session(type);
    const person = await participant();
    await addPayments(person.id);
    await scan(current.id, person).expect(201);
    await scan(visible.id, person).expect(201);
    const before = await ledger(person.id);
    const recordsBefore = await prisma.attendanceRecord.findMany({ where: { registrationId: person.id }, orderBy: { id: "asc" } });
    const recordIds = recordsBefore.map(({ id }) => id);
    const auditsBefore = await prisma.auditLog.findMany({ where: { entityId: { in: recordIds } }, orderBy: { id: "asc" } });
    const detailBefore = await admin.agent.get(`/api/admin/registrations/${person.id}`).expect(200);
    expect(detailBefore.body.data.attendanceRecords).toHaveLength(2);
    expect(detailBefore.body.data._count.attendanceRecords).toBe(2);
    const token = await authorize(current.id);
    const authorizationBefore = await prisma.actionAuthorization.findUniqueOrThrow({ where: { tokenHash: tokenHash(token) } });
    expect(authorizationBefore).toMatchObject({ adminId: admin.id, resourceId: current.id, action: "DELETE_ATTENDANCE_SESSION", usedAt: null });
    expect(authorizationBefore.tokenHash).not.toBe(token);
    const response = await remove(current.id, token).expect(200);
    expect(response.body.data).toEqual({ id: current.id, deletedAt: expect.any(String) });
    const deleted = await prisma.attendanceSession.findUniqueOrThrow({ where: { id: current.id } });
    expect(deleted.deletedAt).toBeInstanceOf(Date);
    expect(deleted.deletedAt!.toISOString()).toBe(response.body.data.deletedAt);
    expect(deleted).toMatchObject({ status: "CLOSED", endedAt: deleted.deletedAt, closedByAdminId: admin.id,
      name: current.name, description: current.description, type, activityId: current.activityId,
      responsibleName: current.responsibleName, eventId, createdByAdminId: current.createdByAdminId,
      startedAt: current.startedAt, createdAt: current.createdAt });
    expect((await prisma.actionAuthorization.findUniqueOrThrow({ where: { tokenHash: tokenHash(token) } })).usedAt).toBeInstanceOf(Date);
    expect(await ledger(person.id)).toEqual(before);
    expect(await prisma.attendanceRecord.findMany({ where: { registrationId: person.id }, orderBy: { id: "asc" } })).toEqual(recordsBefore);
    expect(await prisma.auditLog.findMany({ where: { entityId: { in: recordIds } }, orderBy: { id: "asc" } })).toEqual(auditsBefore);
    const deletionAudits = await prisma.auditLog.findMany({ where: { entityId: current.id, action: "ATTENDANCE_SESSION_DELETED" } });
    expect(deletionAudits).toHaveLength(1);
    expect(deletionAudits[0]).toMatchObject({ adminId: admin.id, entityType: "AttendanceSession", metadata: {
      name: current.name, type, activityId: current.activityId, responsibleName: current.responsibleName,
      previousStatus: "OPEN", preservedRecords: 1, deletedAt: response.body.data.deletedAt,
    } });
    expect(JSON.stringify(deletionAudits)).not.toContain(token);
    const list = await attendance.agent.get(root).expect(200);
    expect(list.body.data.map((item: { id: string }) => item.id)).not.toContain(current.id);
    expect(list.body.data.map((item: { id: string }) => item.id)).toContain(visible.id);
    for (const suffix of ["", "/records", "/records?q=Ana", "/export", "/participants?q=Ana"]) {
      error(await attendance.agent.get(`${root}/${current.id}${suffix}`), 404, "ATTENDANCE_SESSION_NOT_FOUND");
    }
    for (const body of [{ registrationId: person.id, source: "MANUAL" }, { folio: person.folio, source: "MANUAL" }, { qrToken: person.badge!.qrToken }]) {
      error(await call(attendance, "post", `${root}/${current.id}/scan`, body), 404, "ATTENDANCE_SESSION_NOT_FOUND");
    }
    error(await call(attendance, "post", `${root}/${current.id}/close`), 404, "ATTENDANCE_SESSION_NOT_FOUND");
    error(await call(attendance, "patch", `${root}/${current.id}`, sessionBody(type, { deletedAt: null })), 404, "ATTENDANCE_SESSION_NOT_FOUND");
    error(await remove(current.id, token), 404, "ATTENDANCE_SESSION_NOT_FOUND");
    const detail = await admin.agent.get(`/api/admin/registrations/${person.id}`).expect(200);
    expect(detail.body.data.attendanceRecords).toHaveLength(1);
    expect(detail.body.data.attendanceRecords[0].attendanceSessionId).toBe(visible.id);
    expect(detail.body.data._count.attendanceRecords).toBe(1);
    expect(JSON.stringify(detail.body)).not.toContain(current.id);
    expect(JSON.stringify(detail.body)).not.toContain(current.name);
    const registrations = await admin.agent.get("/api/admin/registrations").query({ q: person.folio }).expect(200);
    expect(registrations.body.data.items).toHaveLength(1);
    expect(registrations.body.data.items[0]._count.attendanceRecords).toBe(1);
    // The preserved QR remains usable in another live session after deletion.
    const qrAgain = await call(attendance, "post", `${root}/${visible.id}/scan`, { qrToken: person.badge!.qrToken }).expect(200);
    expect(qrAgain.body.data.status).toBe("ALREADY_REGISTERED");
    expect(await prisma.auditLog.count({ where: { entityId: current.id, action: "ATTENDANCE_SESSION_DELETED" } })).toBe(1);
  });

  it.each(types)("deletes an already closed %s session without rewriting its historical closure", async (type) => {
    const current = await session(type);
    await call(attendance, "post", `${root}/${current.id}/close`).expect(200);
    const closed = await prisma.attendanceSession.findUniqueOrThrow({ where: { id: current.id } });
    await remove(current.id, await authorize(current.id)).expect(200);
    expect(await prisma.attendanceSession.findUniqueOrThrow({ where: { id: current.id } })).toMatchObject({
      status: "CLOSED", endedAt: closed.endedAt, closedByAdminId: attendance.id, deletedAt: expect.any(Date),
    });
    const audits = await prisma.auditLog.findMany({ where: { entityId: current.id, action: "ATTENDANCE_SESSION_DELETED" } });
    expect(audits).toHaveLength(1);
    expect(audits[0]!.metadata).toMatchObject({ previousStatus: "CLOSED", preservedRecords: 0 });
    expect(await prisma.auditLog.count({ where: { entityId: current.id, action: "ATTENDANCE_SESSION_CLOSED" } })).toBe(1);
  });

  it("returns the same not-found contract for unknown session IDs without writing records or delete audits", async () => {
    const id = `missing-${randomUUID()}`;
    const person = await participant();
    for (const suffix of ["", "/records", "/export", "/participants?q=Ana"]) {
      error(await attendance.agent.get(`${root}/${id}${suffix}`), 404, "ATTENDANCE_SESSION_NOT_FOUND");
    }
    error(await scan(id, person), 404, "ATTENDANCE_SESSION_NOT_FOUND");
    error(await call(attendance, "patch", `${root}/${id}`, sessionBody()), 404, "ATTENDANCE_SESSION_NOT_FOUND");
    error(await call(attendance, "post", `${root}/${id}/close`), 404, "ATTENDANCE_SESSION_NOT_FOUND");
    error(await remove(id), 404, "ATTENDANCE_SESSION_NOT_FOUND");
    expect(await prisma.auditLog.count({ where: { entityId: id } })).toBe(0);
  });
});
