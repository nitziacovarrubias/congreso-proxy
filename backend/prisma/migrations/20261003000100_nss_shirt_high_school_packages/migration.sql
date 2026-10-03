-- Ampliación aditiva: no modifica registros, pagos, carnets ni paquetes existentes.
BEGIN;
SET LOCAL lock_timeout = '10s';

ALTER TABLE "Registration"
    ADD COLUMN "nss" VARCHAR(11),
    ADD COLUMN "shirtSize" VARCHAR(3);

-- Misma edición que selecciona getActiveEvent(). En instalaciones nuevas,
-- sin eventos todavía, el seed inicial crea estos dos paquetes.
INSERT INTO "Package" (
    "id", "eventId", "name", "slug", "description", "price", "currency",
    "color", "isActive", "displayOrder", "createdAt", "updatedAt"
)
SELECT 'proxy-' || p.slug || '-' || e.id, e.id, p.name, p.slug,
    p.description, p.price, 'MXN', p.color, true, p.display_order, NOW(), NOW()
FROM (
    SELECT "id" AS id FROM "Event"
    WHERE "isActive" = true
    ORDER BY "startDate" ASC
    LIMIT 1
) e
CROSS JOIN (VALUES
    ('byte', 'BYTE', 'Acceso a conferencias para preparatoria.', 400.00, '#075ff0', -2),
    ('kilobyte', 'KILOBYTE', 'Conferencias y un taller a elección para preparatoria.', 500.00, '#7c3aed', -1)
) AS p(slug, name, description, price, color, display_order)
ON CONFLICT ("eventId", "slug") DO NOTHING;

COMMIT;
