-- MEGABYTE queda disponible por $600 e incluye un taller y una visita.
-- Los pagos, carnets y asignaciones no se modifican con esta migración.
UPDATE "Package" AS p
SET
    "price" = 600.00,
    "description" = 'Conferencias, un taller, una visita industrial, eventos sociales y constancia.',
    "updatedAt" = CURRENT_TIMESTAMP
FROM "Event" AS e
WHERE
    p."eventId" = e."id"
    AND e."edition" = '2026'
    AND p."slug" = 'megabyte';

-- Los registros MEGABYTE que todavía no tienen ningún pago reciben el precio
-- vigente. Los registros pagados o con abonos conservan su precio histórico.
UPDATE "Registration" AS r
SET
    "packagePriceSnapshot" = 600.00,
    "updatedAt" = CURRENT_TIMESTAMP
FROM "Package" AS p, "Event" AS e
WHERE
    r."packageId" = p."id"
    AND p."eventId" = e."id"
    AND e."edition" = '2026'
    AND p."slug" = 'megabyte'
    AND r."financialStatus" = 'UNPAID'
    AND r."amountPaid" = 0
    AND r."deletedAt" IS NULL;
