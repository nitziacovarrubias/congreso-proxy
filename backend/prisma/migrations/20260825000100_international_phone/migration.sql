ALTER TABLE "Registration"
DROP CONSTRAINT IF EXISTS "Registration_phone_format_check";

ALTER TABLE "Registration"
ADD CONSTRAINT "Registration_phone_format_check"
CHECK ("phone" ~ '^\+[1-9][0-9]{7,14}$');