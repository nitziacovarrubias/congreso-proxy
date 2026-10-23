import type {
    AdminUser,
    AdminUsersResponse,
    Activity,
    AttendanceParticipant,
    AttendanceRecord,
    AttendanceScanInput,
    AttendanceScanResult,
    AttendanceSession,
    AttendanceSessionInput,
    BadgeStyle,
    EventInfo,
    FinancialSummary,
    PackageRegistrationSummary,
    Pagination,
    ProtectedAction,
    Permission,
    PublicPackage,
    PublicRegistrationReceipt,
    RegistrationDetail,
    RegistrationFormData,
    RegistrationRow,
    RegistrationSuccess,
} from "./types";

const API_BASE = (import.meta.env.VITE_API_URL || "http://localhost:4000/api").replace(/\/$/, "");
const CSRF_STORAGE_KEY = "proxy_csrf_token";
let csrfToken = typeof window === "undefined" ? null : window.sessionStorage.getItem(CSRF_STORAGE_KEY);

type ApiEnvelope<T> = { success: true; data: T; message: string; requestId: string };
type ApiErrorEnvelope = {
    success: false;
    message: string;
    error?: { code?: string; details?: unknown };
    requestId?: string;
};

export class ApiError extends Error {
    status: number;
    code: string;
    details: unknown;

    constructor(
        message: string,
        status: number,
        code = "REQUEST_FAILED",
        details: unknown = null,
    ) {
        super(message);
        this.status = status;
        this.code = code;
        this.details = details;
    }
}

function cookie(name: string) {
    const prefix = `${name}=`;
    return document.cookie
        .split(";")
        .map((item) => item.trim())
        .find((item) => item.startsWith(prefix))
        ?.slice(prefix.length);
}

function rememberCsrf(value: unknown) {
    if (typeof value !== "string" || !value) return;
    csrfToken = value;
    window.sessionStorage.setItem(CSRF_STORAGE_KEY, value);
}

function forgetCsrf() {
    csrfToken = null;
    window.sessionStorage.removeItem(CSRF_STORAGE_KEY);
}

async function parseError(response: Response) {
    const body = (await response.json().catch(() => null)) as ApiErrorEnvelope | null;
    return new ApiError(body?.message || `La solicitud falló (${response.status}).`, response.status, body?.error?.code, body?.error?.details);
}

async function request<T>(path: string, options: RequestInit = {}) {
    const headers = new Headers(options.headers);
    if (options.body && !(options.body instanceof FormData)) headers.set("Content-Type", "application/json");
    if (options.method && !["GET", "HEAD"].includes(options.method.toUpperCase())) {
        const csrf = csrfToken || cookie("proxy_csrf");
        if (csrf) headers.set("X-CSRF-Token", decodeURIComponent(csrf));
    }
    const response = await fetch(`${API_BASE}${path}`, { ...options, headers, credentials: "include" });
    if (!response.ok) throw await parseError(response);
    const body = (await response.json()) as ApiEnvelope<T>;
    if (body.data && typeof body.data === "object" && "csrfToken" in body.data) {
        rememberCsrf((body.data as { csrfToken?: unknown }).csrfToken);
    }
    return body.data;
}

async function download(path: string, options: RequestInit, fileName: string) {
    const headers = new Headers(options.headers);
    if (options.method && !["GET", "HEAD"].includes(options.method.toUpperCase())) {
        const csrf = csrfToken || cookie("proxy_csrf");
        if (csrf) headers.set("X-CSRF-Token", decodeURIComponent(csrf));
        if (options.body && !(options.body instanceof FormData)) headers.set("Content-Type", "application/json");
    }
    const response = await fetch(`${API_BASE}${path}`, { ...options, headers, credentials: "include" });
    if (!response.ok) throw await parseError(response);
    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = fileName;
    document.body.append(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

function queryString(values: Record<string, string | number | undefined>) {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(values)) if (value !== undefined && value !== "") params.set(key, String(value));
    const result = params.toString();
    return result ? `?${result}` : "";
}

export const api = {
    public: {
        event: () => request<EventInfo>("/public/event"),
        packages: () => request<PublicPackage[]>("/public/packages"),
        currentRegistration: (registrationToken: string) =>
            request<PublicRegistrationReceipt>("/public/registrations/current", {
                headers: { "X-Registration-Token": registrationToken },
            }),
        register: (data: RegistrationFormData, idempotencyKey: string, registrationToken: string) =>
            request<RegistrationSuccess>("/public/registrations", {
                method: "POST",
                headers: {
                    "Idempotency-Key": idempotencyKey,
                    "X-Registration-Token": registrationToken,
                },
                body: JSON.stringify(data),
            }),
    },
    auth: {
        login: (identifier: string, password: string) =>
            request<{ user: AdminUser; csrfToken: string }>("/admin/auth/login", {
                method: "POST",
                body: JSON.stringify({ identifier, password }),
            }),
        me: () => request<{ user: AdminUser; csrfToken?: string | null }>("/admin/auth/me"),
        logout: async () => {
            try {
                return await request<null>("/admin/auth/logout", { method: "POST" });
            } finally {
                forgetCsrf();
            }
        },
        authorize: (password: string, action: ProtectedAction, resourceId: string) =>
            request<{ token: string; expiresAt: string }>("/admin/auth/confirm-action", {
                method: "POST",
                body: JSON.stringify({ password, action, resourceId }),
            }),
    },
    users: {
        list: () => request<AdminUsersResponse>("/admin/users"),
        updatePermissions: (id: string, extraPermissions: Permission[], authorization: string) =>
            request(`/admin/users/${id}/permissions`, {
                method: "PATCH",
                headers: { "X-Action-Authorization": authorization },
                body: JSON.stringify({ extraPermissions }),
            }),
    },
    registrations: {
        list: (params: Record<string, string | number | undefined>) =>
            request<{ items: RegistrationRow[]; pagination: Pagination }>(`/admin/registrations${queryString(params)}`),
        detail: (id: string) => request<RegistrationDetail>(`/admin/registrations/${id}`),
        create: (data: unknown, allowDuplicate = false) =>
            request<{ registration: RegistrationRow; duplicates: unknown[] }>(`/admin/registrations?allowDuplicate=${allowDuplicate}`, {
                method: "POST",
                body: JSON.stringify(data),
            }),
        update: (id: string, data: unknown, authorization: string) =>
            request<RegistrationRow>(`/admin/registrations/${id}`, {
                method: "PATCH",
                headers: { "X-Action-Authorization": authorization },
                body: JSON.stringify(data),
            }),
        recordPayment: (id: string, data: { amount: number; targetStatus: "PARTIAL" | "PAID"; badgeStyle: BadgeStyle; workshopId?: string | null; visitId?: string | null }, authorization: string) =>
            request(`/admin/registrations/${id}/payments`, {
                method: "POST",
                headers: { "X-Action-Authorization": authorization },
                body: JSON.stringify(data),
            }),
        voidPayment: (registrationId: string, paymentId: string, reason: string, authorization: string) =>
            request(`/admin/registrations/${registrationId}/payments/${paymentId}/void`, { method: "POST", headers: { "X-Action-Authorization": authorization }, body: JSON.stringify({ reason }) }),
        cancelReservation: (id: string, reason: string, authorization: string) =>
            request(`/admin/registrations/${id}/cancel-reservation`, { method: "POST", headers: { "X-Action-Authorization": authorization }, body: JSON.stringify({ reason }) }),
        cancel: (id: string, authorization: string) =>
            request(`/admin/registrations/${id}/cancel`, { method: "POST", headers: { "X-Action-Authorization": authorization } }),
        remove: (id: string, authorization: string) =>
            request(`/admin/registrations/${id}`, { method: "DELETE", headers: { "X-Action-Authorization": authorization } }),
        packageSummary: () => request<PackageRegistrationSummary[]>("/admin/registrations/package-summary"),
        exportUrl: `${API_BASE}/admin/registrations/export`,
    },
    badges: {
        previewUrl: (registrationId: string) => `${API_BASE}/admin/badges/${registrationId}/preview`,
        downloadPng: (registrationId: string, folio: string) =>
            download(`/admin/badges/${registrationId}/png`, {}, `carnet-${folio}.png`),
        downloadPdf: (registrationId: string, folio: string) =>
            download(`/admin/badges/${registrationId}/pdf`, {}, `carnet-${folio}.pdf`),
        downloadBatch: (filters: { packageId?: string; registrationIds?: string[] } = {}) =>
            download("/admin/badges/batch-pdf", { method: "POST", body: JSON.stringify(filters) }, "carnets-proxy-carta.pdf"),
        regenerate: (registrationId: string, authorization: string, badgeStyle?: BadgeStyle) =>
            request(`/admin/badges/${registrationId}/regenerate`, {
                method: "POST",
                headers: { "X-Action-Authorization": authorization },
                body: JSON.stringify({ badgeStyle }),
            }),
        revoke: (registrationId: string, authorization: string) =>
            request(`/admin/badges/${registrationId}/revoke`, { method: "POST", headers: { "X-Action-Authorization": authorization } }),
    },
    settings: {
        updatePackage: (packageId: string, price: number) =>
            request(`/admin/badges/packages/${packageId}`, {
                method: "PATCH",
                body: JSON.stringify({ price }),
            }),
    },
    attendance: {
        list: () => request<AttendanceSession[]>("/admin/attendance-sessions"),
        create: (data: AttendanceSessionInput) =>
            request<AttendanceSession>("/admin/attendance-sessions", { method: "POST", body: JSON.stringify(data) }),
        update: (id: string, data: AttendanceSessionInput) =>
            request<AttendanceSession>(`/admin/attendance-sessions/${id}`, { method: "PATCH", body: JSON.stringify(data) }),
        remove: (id: string, authorization: string) =>
            request<{ id: string; deletedAt: string }>(`/admin/attendance-sessions/${id}`, {
                method: "DELETE",
                headers: { "X-Action-Authorization": authorization },
            }),
        participants: (id: string, q = "") =>
            request<{ items: AttendanceParticipant[]; hasMore: boolean }>(`/admin/attendance-sessions/${id}/participants${queryString({ q })}`),
        close: (id: string) => request<AttendanceSession>(`/admin/attendance-sessions/${id}/close`, { method: "POST" }),
        scan: (id: string, data: AttendanceScanInput) =>
            request<AttendanceScanResult>(`/admin/attendance-sessions/${id}/scan`, { method: "POST", body: JSON.stringify(data) }),
        records: (id: string, q = "", page = 1, pageSize = 100) =>
            request<{ items: AttendanceRecord[]; pagination: Pagination }>(`/admin/attendance-sessions/${id}/records${queryString({ q, page, pageSize })}`),
        exportUrl: (id: string) => `${API_BASE}/admin/attendance-sessions/${id}/export`,
    },
    activities: {
        list: (type?: "WORKSHOP" | "VISIT", active = false) => request<Activity[]>(`/admin/activities${queryString({ type, active: active ? "true" : undefined })}`),
        create: (type: "WORKSHOP" | "VISIT", data: unknown) => request<Activity>(`/admin/activities/${type}`, { method: "POST", body: JSON.stringify(data) }),
        update: (id: string, data: unknown) => request<Activity>(`/admin/activities/${id}`, { method: "PATCH", body: JSON.stringify(data) }),
    },
    financials: {
        summary: () => request<FinancialSummary>("/admin/financials"),
        exportUrl: `${API_BASE}/admin/financials/export`,
    },
};

export { API_BASE };
