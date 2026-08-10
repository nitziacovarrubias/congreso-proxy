import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function ProtectedRoute({ children }: { children: React.ReactNode }) {
    const { user, loading } = useAuth();
    const location = useLocation();

    if (loading) return <div className="routeLoading" role="status">Verificando sesión…</div>;
    if (!user) return <Navigate to="/admin/login" replace state={{ from: location.pathname }} />;
    return <>{children}</>;
}