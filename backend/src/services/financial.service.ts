import { prisma } from "../db/prisma.js";
import { createMultiSheetWorkbook } from "./excel.service.js";

const timeZone = "America/Hermosillo";

function localDay(value: Date) {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(value);
  const part = (type: Intl.DateTimeFormatPartTypes) => parts.find((item) => item.type === type)?.value ?? "";
  return `${part("year")}-${part("month")}-${part("day")}`;
}

export async function financialSummary(input: { from?: Date; to?: Date } = {}) {
  const payments = await prisma.payment.findMany({
    where: { status: "CONFIRMED", confirmedAt: { ...(input.from ? { gte: input.from } : {}), ...(input.to ? { lte: input.to } : {}) } },
    orderBy: [{ registrationId: "asc" }, { confirmedAt: "asc" }, { createdAt: "asc" }],
    include: { registration: { select: { id: true, folio: true, firstName: true, lastName: true, secondLastName: true, packageNameSnapshot: true, packagePriceSnapshot: true } }, confirmedByAdmin: { select: { id: true, username: true, email: true, fullName: true } } },
  });
  const running = new Map<string, number>();
  const movements = payments.map((payment) => {
    const before = running.get(payment.registrationId) ?? 0;
    const after = Math.max(before + Number(payment.amount), 0);
    running.set(payment.registrationId, after);
    const movementType = payment.kind === "PAYMENT" ? (after >= Number(payment.registration.packagePriceSnapshot) ? "PAGO" : "ABONO") : payment.kind === "VOID" ? "CANCELACIÓN" : "REEMBOLSO";
    return {
      id: payment.id, day: localDay(payment.confirmedAt ?? payment.createdAt), occurredAt: payment.confirmedAt ?? payment.createdAt,
      amount: Number(payment.amount), kind: payment.kind, movementType, folio: payment.registration.folio,
      participant: [payment.registration.firstName, payment.registration.lastName, payment.registration.secondLastName].filter(Boolean).join(" "),
      package: payment.registration.packageNameSnapshot, operator: payment.confirmedByAdmin?.fullName ?? payment.confirmedByAdmin?.username ?? "Sistema",
      operatorId: payment.confirmedByAdmin?.id ?? "system", reason: payment.reversalReason,
    };
  });
  const dailyMap = new Map<string, { day: string; partialCount: number; paidCount: number; adjustmentCount: number; received: number; adjustments: number; net: number }>();
  const operatorMap = new Map<string, { operatorId: string; operator: string; partialCount: number; paidCount: number; adjustmentCount: number; received: number; adjustments: number; net: number }>();
  for (const movement of movements) {
    const daily = dailyMap.get(movement.day) ?? { day: movement.day, partialCount: 0, paidCount: 0, adjustmentCount: 0, received: 0, adjustments: 0, net: 0 };
    const operator = operatorMap.get(movement.operatorId) ?? { operatorId: movement.operatorId, operator: movement.operator, partialCount: 0, paidCount: 0, adjustmentCount: 0, received: 0, adjustments: 0, net: 0 };
    if (movement.movementType === "ABONO") { daily.partialCount += 1; operator.partialCount += 1; }
    else if (movement.movementType === "PAGO") { daily.paidCount += 1; operator.paidCount += 1; }
    else { daily.adjustmentCount += 1; operator.adjustmentCount += 1; }
    if (movement.amount > 0) { daily.received += movement.amount; operator.received += movement.amount; }
    else { daily.adjustments += Math.abs(movement.amount); operator.adjustments += Math.abs(movement.amount); }
    daily.net += movement.amount; operator.net += movement.amount;
    dailyMap.set(movement.day, daily); operatorMap.set(movement.operatorId, operator);
  }
  const daily = [...dailyMap.values()].sort((a, b) => b.day.localeCompare(a.day));
  const operators = [...operatorMap.values()].sort((a, b) => b.net - a.net);
  const totals = daily.reduce((sum, item) => ({ partialCount: sum.partialCount + item.partialCount, paidCount: sum.paidCount + item.paidCount, adjustmentCount: sum.adjustmentCount + item.adjustmentCount, received: sum.received + item.received, adjustments: sum.adjustments + item.adjustments, net: sum.net + item.net }), { partialCount: 0, paidCount: 0, adjustmentCount: 0, received: 0, adjustments: 0, net: 0 });
  return { totals, daily, operators, movements: movements.sort((a, b) => b.occurredAt.getTime() - a.occurredAt.getTime()) };
}

export async function financialWorkbook() {
  const data = await financialSummary();
  const subtitle = `Generado el ${new Date().toLocaleString("es-MX", { timeZone })}`;
  return createMultiSheetWorkbook([
    { title: "Resumen diario", subtitle, worksheetName: "Por día", columns: [
      { header: "Fecha", key: "day", width: 16 }, { header: "Abonos", key: "partialCount", width: 12, format: "integer" }, { header: "Pagos", key: "paidCount", width: 12, format: "integer" },
      { header: "Ajustes", key: "adjustmentCount", width: 12, format: "integer" }, { header: "Recibido", key: "received", width: 18, format: "currency" }, { header: "Cancelado/reembolsado", key: "adjustments", width: 24, format: "currency" }, { header: "Neto", key: "net", width: 18, format: "currency" },
    ], rows: data.daily },
    { title: "Resumen por operador", subtitle, worksheetName: "Por operador", columns: [
      { header: "Operador", key: "operator", width: 38 }, { header: "Abonos", key: "partialCount", width: 12, format: "integer" }, { header: "Pagos", key: "paidCount", width: 12, format: "integer" },
      { header: "Ajustes", key: "adjustmentCount", width: 12, format: "integer" }, { header: "Recibido", key: "received", width: 18, format: "currency" }, { header: "Ajustes", key: "adjustments", width: 18, format: "currency" }, { header: "Neto", key: "net", width: 18, format: "currency" },
    ], rows: data.operators },
    { title: "Movimientos financieros", subtitle, worksheetName: "Movimientos", columns: [
      { header: "Fecha y hora", key: "occurredAt", width: 22, format: "datetime" }, { header: "Tipo", key: "movementType", width: 16 }, { header: "Monto", key: "amount", width: 16, format: "currency" },
      { header: "Folio", key: "folio", width: 22 }, { header: "Participante", key: "participant", width: 36 }, { header: "Paquete", key: "package", width: 18 }, { header: "Operador", key: "operator", width: 36 }, { header: "Motivo", key: "reason", width: 42 },
    ], rows: data.movements },
  ]);
}
