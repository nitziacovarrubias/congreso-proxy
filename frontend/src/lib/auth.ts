export type Role = "ADMIN" | "STAFF";

export type AuthUser = {
    id: number;
    email: string;
    role: Role;
};

const TOKEN_KEY = "proxy_token";
const USER_KEY = "proxy_user";

export function getToken() {
    return localStorage.getItem(TOKEN_KEY);
}

export function getUser(): AuthUser | null {
    const raw = localStorage.getItem(USER_KEY);
    if (!raw) return null;
    try {
        return JSON.parse(raw) as AuthUser;
    } catch {
        return null;
    }
}

export function setAuth(token: string, user: AuthUser) {
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function clearAuth() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
}
