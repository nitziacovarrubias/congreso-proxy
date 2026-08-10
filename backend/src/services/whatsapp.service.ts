import type { Event, Package, Registration } from "@prisma/client";
import { env } from "../config/env.js";
import { prisma } from "../db/prisma.js";
import { formatHermosillo } from "../utils/dates.js";

type RegistrationWithRelations = Registration & { event: Event; package: Package };

function fullName(registration: Registration) {
    return [registration.firstName, registration.lastName, registration.secondLastName].filter(Boolean).join(" ");
}

function academicSummary(registration: Registration) {
    if (!registration.isStudent) return "Actualmente no soy estudiante.";
    if (registration.isITHStudent) {
        return `Soy estudiante del ITH, carrera ${registration.career ?? "no indicada"}, semestre ${registration.semester ?? "no indicado"}.`;
    }
    return `Soy estudiante de ${registration.institutionName ?? "otra institución"}.`;
}

export function buildWhatsAppLink(registration: RegistrationWithRelations) {
    const amount = Number(registration.packagePriceSnapshot).toLocaleString("es-MX", {
        style: "currency",
        currency: registration.package.currency,
    });
    const message = `Hola, mi nombre es ${fullName(registration)}. Deseo continuar con mi solicitud de registro al Congreso PROXY ${registration.event.edition}. Seleccioné el paquete ${registration.packageNameSnapshot}, con un importe de ${amount}. Mi folio de solicitud es ${registration.folio}. ${academicSummary(registration)} ¿Podrían indicarme los pasos para realizar el pago por transferencia o en efectivo? Quedo pendiente. Gracias.`;
    return `https://wa.me/${env.WHATSAPP_PHONE}?text=${encodeURIComponent(message)}`;
}

async function sendCloudTemplate(registration: RegistrationWithRelations) {
    const phoneId = env.WHATSAPP_CLOUD_PHONE_NUMBER_ID;
    const accessToken = env.WHATSAPP_CLOUD_ACCESS_TOKEN;
    if (!phoneId || !accessToken) return null;

    const amount = Number(registration.packagePriceSnapshot).toLocaleString("es-MX", {
        style: "currency",
        currency: registration.package.currency,
    });
    const response = await fetch(
        `https://graph.facebook.com/${env.WHATSAPP_CLOUD_API_VERSION}/${phoneId}/messages`,
        {
            method: "POST",
            headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
            body: JSON.stringify({
                messaging_product: "whatsapp",
                to: registration.phone.replace(/\D/g, ""),
                type: "template",
                template: {
                    name: env.WHATSAPP_TEMPLATE_NAME,
                    language: { code: env.WHATSAPP_TEMPLATE_LANGUAGE },
                    components: [
                        {
                            type: "body",
                            parameters: [
                                { type: "text", text: registration.firstName },
                                { type: "text", text: registration.event.edition },
                                { type: "text", text: registration.folio },
                                { type: "text", text: registration.packageNameSnapshot },
                                { type: "text", text: amount },
                                { type: "text", text: formatHermosillo(registration.event.startDate) },
                                { type: "text", text: registration.event.location },
                            ],
                        },
                    ],
                },
            }),
        },
    );

    const result = (await response.json().catch(() => ({}))) as { messages?: Array<{ id?: string }>; error?: { code?: number } };
    if (!response.ok) throw new Error(`WHATSAPP_HTTP_${response.status}_${result.error?.code ?? "UNKNOWN"}`);
    return result.messages?.[0]?.id ?? null;
}

export async function deliverWhatsApp(registration: RegistrationWithRelations) {
    const link = buildWhatsAppLink(registration);
    const cloudConfigured = Boolean(env.WHATSAPP_CLOUD_PHONE_NUMBER_ID && env.WHATSAPP_CLOUD_ACCESS_TOKEN);

    if (env.WHATSAPP_MODE !== "CLOUD_API" || !cloudConfigured) {
        await prisma.whatsAppDelivery.create({
            data: { registrationId: registration.id, status: "LINK_READY", providerMode: "LINK" },
        });
        return { mode: "LINK" as const, status: "LINK_READY" as const, link };
    }

    try {
        const providerRef = await sendCloudTemplate(registration);
        await prisma.whatsAppDelivery.create({
            data: { registrationId: registration.id, status: "SENT", providerMode: "CLOUD_API", providerRef },
        });
        return { mode: "CLOUD_API" as const, status: "SENT" as const, link: null };
    } catch (error) {
        const errorCode = error instanceof Error ? error.message.slice(0, 120) : "UNKNOWN";
        await prisma.whatsAppDelivery.create({
            data: { registrationId: registration.id, status: "FAILED", providerMode: "CLOUD_API", errorCode },
        });
        return { mode: "CLOUD_API" as const, status: "FAILED" as const, link };
    }
}