DROP TABLE IF EXISTS "WhatsAppDelivery";

ALTER TABLE "Registration"
DROP COLUMN IF EXISTS "whatsappConsent";

DROP TYPE IF EXISTS "DeliveryStatus";