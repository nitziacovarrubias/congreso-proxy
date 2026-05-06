import { clearAuth, getUser } from "../../lib/auth";
import { useNavigate } from "react-router-dom";

export default function AdminHome() {
    const nav = useNavigate();
    const user = getUser();

    return (
        <div style={{ padding: 24 }}>
            <h1>Admin</h1>
            <p style={{ opacity: 0.75 }}>Sesión: {user?.email}</p>
            <button
                onClick={() => {
                    clearAuth();
                    nav("/portal/login", { replace: true });
                }}
            >
                Cerrar sesión
            </button>
        </div>
    );
}
