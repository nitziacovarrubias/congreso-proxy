import { getToken } from "./auth";
import type { PackageTier, ParticipantType, CareerValue } from "./types";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:4000";

async function request<T>(path: string, opts: RequestInit = {}): Promise<T> {
    const token = getToken();

    const headers: Record<string, string> = {
        "Content-Type": "application/json",
        ...(opts.headers as any),
    };

    if (token) headers.Authorization = `Bearer ${token}`;

    const res = await fetch(`${API_URL}${path}`, { ...opts, headers });

    if (!res.ok) {
        let msg = "Request failed";
        try {
            const data = await res.json();
            msg = data?.message || msg;
        } catch { }
        throw new Error(msg);
    }

    return res.json();
}

export type CreateParticipantPayload = {
    fullName: string;
    email: string;
    type: ParticipantType;
    package: PackageTier;
    controlNumber?: string;
    semester?: number;
    career?: CareerValue;
};

export type CreateParticipantResponse = {
    participant?: any;
    ticket?: { id: number; folio: string; qrToken: string; package: PackageTier };
    ticketId?: number; 
    folio?: string;
    qrToken?: string;
};

export type ParticipantRow = {
    id: number;
    fullName: string;
    email: string;
    type: ParticipantType;
    controlNumber?: string | null;
    semester?: number | null;
    career?: string | null;
    ticket?: {
        id: number;
        folio: string;
        package: PackageTier;
        isActive?: boolean;
    };
};

export async function openBadgePdf(ticketId: number) {
    const token = getToken();
    if (!token) throw new Error("No hay sesión");

    const API_URL = import.meta.env.VITE_API_URL || "http://localhost:4000";
    const res = await fetch(`${API_URL}/tickets/${ticketId}/badge.pdf`, {
        headers: {
            Authorization: `Bearer ${token}`,
        },
    });

    if (!res.ok) {
        const txt = await res.text().catch(() => "");
        throw new Error(`No se pudo abrir el carnet (${res.status}). ${txt}`);
    }

    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    window.open(url, "_blank", "noopener,noreferrer");

    setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

export const api = {
    createParticipant: (payload: CreateParticipantPayload) =>
        request<CreateParticipantResponse>("/participants", {
            method: "POST",
            body: JSON.stringify(payload),
        }),

    listParticipants: async (q: string) => {
        const res: any = await request<any>(
            "/participants" + (q ? `?q=${encodeURIComponent(q)}` : ""),
        );
        const items = Array.isArray(res)
            ? res
            : Array.isArray(res?.items)
                ? res.items
                : Array.isArray(res?.participants)
                    ? res.participants
                    : Array.isArray(res?.data)
                        ? res.data
                        : [];
        return { items };
    },

    badgePdfUrl: (ticketId: number) => `${API_URL}/tickets/${ticketId}/badge.pdf`,
};
