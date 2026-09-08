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
        FRONTEND_ORIGIN: z.string().min(1).default("http://localhost:5173"),
        COOKIE_DOMAIN: z.string().optional(),
        JWT_SECRET: z.string().min(32, "JWT_SECRET debe contener al menos 32 caracteres"),
        ADMIN_SEED_EMAIL: z.string().email().default("admin@proxy.com"),
        ADMIN_SEED_PASSWORD: z.string().min(10).optional(),
        ADMIN_SEED_FULL_NAME: z.string().min(2).default("Administración Congreso PROXY"),
        ADMIN_SEED_PHONE: z.string().optional(),
        PAYMENT_OPERATORS_PASSWORD: z.string().min(10).optional(),
        ATTENDANCE_OPERATOR_EMAIL: z.string().email().optional(),
        ATTENDANCE_OPERATOR_PASSWORD: z.string().min(10).optional(),
        ATTENDANCE_OPERATOR_FULL_NAME: z.string().min(2).optional(),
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
export const allowedFrontendOrigins = env.FRONTEND_ORIGIN.split(",").map((origin) => origin.trim()).filter(Boolean);
