import type {
    AdminUser,
    AttendanceScanResult,
    AttendanceSession,
    EventInfo,
    PackageRegistrationSummary,
    Pagination,
    ProtectedAction,
    PublicPackage,
    RegistrationDetail,
    RegistrationFormData,
    RegistrationRow,
    RegistrationSuccess,
} from "./types";

const API_BASE = (import.meta.env.VITE_API_URL || "http://localhost:4000/api").replace(/\/$/, "");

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

async function parseError(response: Response) {
    const body = (await response.json().catch(() => null)) as ApiErrorEnvelope | null;
    return new ApiError(body?.message || `La solicitud falló (${response.status}).`, response.status, body?.error?.code, body?.error?.details);
}

async function request<T>(path: string, options: RequestInit = {}) {
    const headers = new Headers(options.headers);
    if (options.body && !(options.body instanceof FormData)) headers.set("Content-Type", "application/json");
    if (options.method && !["GET", "HEAD"].includes(options.method.toUpperCase())) {
        const csrf = cookie("proxy_csrf");
        if (csrf) headers.set("X-CSRF-Token", decodeURIComponent(csrf));
    }
    const response = await fetch(`${API_BASE}${path}`, { ...options, headers, credentials: "include" });
    if (!response.ok) throw await parseError(response);
    const body = (await response.json()) as ApiEnvelope<T>;
    return body.data;
}

async function download(path: string, options: RequestInit, fileName: string) {
    const headers = new Headers(options.headers);
    if (options.method && !["GET", "HEAD"].includes(options.method.toUpperCase())) {
        const csrf = cookie("proxy_csrf");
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
        register: (data: RegistrationFormData, idempotencyKey: string) =>
            request<RegistrationSuccess>("/public/registrations", {
                method: "POST",
                headers: { "Idempotency-Key": idempotencyKey },
                body: JSON.stringify(data),
            }),
    },
    auth: {
        login: (email: string, password: string) =>
            request<{ user: AdminUser; csrfToken: string }>("/admin/auth/login", {
                method: "POST",
                body: JSON.stringify({ email, password }),
            }),
        me: () => request<{ user: AdminUser }>("/admin/auth/me"),
        logout: () => request<null>("/admin/auth/logout", { method: "POST" }),
        authorize: (pin: string, action: ProtectedAction, resourceId: string) =>
            request<{ token: string; expiresAt: string }>("/admin/auth/confirm-action", {
                method: "POST",
                body: JSON.stringify({ pin, action, resourceId }),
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
        markPaid: (id: string, amount: number, authorization: string) =>
            request(`/admin/registrations/${id}/mark-paid`, {
                method: "POST",
                headers: { "X-Action-Authorization": authorization },
                body: JSON.stringify({ amount }),
            }),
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
        regenerate: (registrationId: string, authorization: string) =>
            request(`/admin/badges/${registrationId}/regenerate`, { method: "POST", headers: { "X-Action-Authorization": authorization } }),
        revoke: (registrationId: string, authorization: string) =>
            request(`/admin/badges/${registrationId}/revoke`, { method: "POST", headers: { "X-Action-Authorization": authorization } }),
        updateTemplate: (packageId: string, file: File) => {
            const form = new FormData();
            form.append("background", file);
            return request(`/admin/badges/templates/${packageId}`, { method: "PATCH", body: form });
        },
    },
    settings: {
        backgroundUrl: (packageId: string) => `${API_BASE}/admin/badges/templates/${packageId}/background`,
        updatePackage: (packageId: string, price: number) =>
            request(`/admin/badges/packages/${packageId}`, {
                method: "PATCH",
                body: JSON.stringify({ price }),
            }),
        updateBadgeBackground: (packageId: string, file: File) => {
            const form = new FormData();
            form.append("background", file);
            return request(`/admin/badges/templates/${packageId}`, { method: "PATCH", body: form });
        },
    },
    attendance: {
        list: () => request<AttendanceSession[]>("/admin/attendance-sessions"),
        create: (data: { name: string; description?: string }) =>
            request<AttendanceSession>("/admin/attendance-sessions", { method: "POST", body: JSON.stringify(data) }),
        close: (id: string) => request<AttendanceSession>(`/admin/attendance-sessions/${id}/close`, { method: "POST" }),
        scan: (id: string, data: { qrToken?: string; folio?: string; source: "QR_CAMERA" | "MANUAL" }) =>
            request<AttendanceScanResult>(`/admin/attendance-sessions/${id}/scan`, { method: "POST", body: JSON.stringify(data) }),
        records: (id: string, q = "") =>
            request<{ items: Array<Record<string, unknown>>; pagination: Pagination }>(`/admin/attendance-sessions/${id}/records${queryString({ q, pageSize: 100 })}`),
        exportUrl: (id: string) => `${API_BASE}/admin/attendance-sessions/${id}/export`,
    },
};

export { API_BASE };
