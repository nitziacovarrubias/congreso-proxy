import "dotenv/config";
import { z } from "zod";

const booleanFromString = z
    .enum(["true", "false"])
    .default("false")
    .transform((value) => value === "true");

const schema = z
    .object({
        NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
        PORT: z.coerce.number().int().positive().default(4000),
        DATABASE_URL: z.string().min(1, "DATABASE_URL es obligatoria"),
        FRONTEND_ORIGIN: z.string().url().default("http://localhost:5173"),
        JWT_SECRET: z.string().min(32, "JWT_SECRET debe contener al menos 32 caracteres"),
        ADMIN_SEED_EMAIL: z.string().email().default("admin@proxy.com"),
        ADMIN_SEED_PASSWORD: z.string().min(10).optional(),
        ADMIN_CONFIRMATION_PIN: z.string().min(4).max(12).optional(),
        WHATSAPP_MODE: z.enum(["LINK", "CLOUD_API"]).default("LINK"),
        WHATSAPP_PHONE: z.string().regex(/^\d{10,15}$/).default("526624148395"),
        WHATSAPP_CLOUD_API_VERSION: z.string().default("v23.0"),
        WHATSAPP_CLOUD_PHONE_NUMBER_ID: z.string().optional(),
        WHATSAPP_CLOUD_ACCESS_TOKEN: z.string().optional(),
        WHATSAPP_TEMPLATE_NAME: z.string().default("proxy_registration_received"),
        WHATSAPP_TEMPLATE_LANGUAGE: z.string().default("es_MX"),
        STORAGE_DRIVER: z.literal("local").default("local"),
        STORAGE_LOCAL_PATH: z.string().default("storage"),
        TRUST_PROXY: booleanFromString,
    })
    .superRefine((value, ctx) => {
        if (value.NODE_ENV === "production" && value.JWT_SECRET.toLowerCase().includes("replace")) {
            ctx.addIssue({
                code: "custom",
                path: ["JWT_SECRET"],
                message: "JWT_SECRET debe reemplazarse antes de producción",
            });
        }
    });

const parsed = schema.safeParse(process.env);

if (!parsed.success) {
    const details = parsed.error.issues.map((issue) => `${issue.path.join(".")}: ${issue.message}`);
    throw new Error(`Configuración inválida:\n${details.join("\n")}`);
}

export const env = parsed.data;
export const isProduction = env.NODE_ENV === "production";