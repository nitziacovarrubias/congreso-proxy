import { Navigate } from "react-router-dom";
import { getToken, getUser } from "../lib/auth.ts";
import type { Role } from "../lib/auth.ts";

export default function ProtectedRoute({
    allow,
    children,
}: {
    allow: Role[];
    children: React.ReactNode;
}) {
    const token = getToken();
    const user = getUser();

    if (!token || !user) return <Navigate to="/portal/login" replace />;
    if (!allow.includes(user.role)) return <Navigate to="/portal/login" replace />;

    return <>{children}</>;
}
