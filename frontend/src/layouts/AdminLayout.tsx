import { Outlet, useLocation, useNavigate } from "react-router-dom";
import "../pages/Admin/Admin.css";
import SidebarLink from "../components/Admin/SidebarLink.tsx";
import { clearAuth, getUser } from "../lib/auth";

const LOGO_SRC = "logo.png";

function usePageTitle() {
    const { pathname } = useLocation();
    if (pathname.startsWith("/admin/participants/new")) return "Nuevo participante";
    if (pathname.startsWith("/admin/participants")) return "Participantes";
    if (pathname.startsWith("/admin/sessions")) return "Sesiones";
    if (pathname.startsWith("/admin/access")) return "Accesos por paquete";
    return "Dashboard";
}

export default function AdminLayout() {
    const nav = useNavigate();
    const user = getUser();
    const title = usePageTitle();

    return (
        <div className="adminApp">
            <div className="adminShell">
                <aside className="adminSidebar">
                    <div className="brandRow">
                        <img className="brandLogo" src={LOGO_SRC} alt="Proxy" />
                        <div className="brandText">
                            <div className="brandTitle">PROXY 2026</div>
                            <div className="brandSub">Admin Panel · {user?.email}</div>
                        </div>
                    </div>

                    <div className="navGroup">
                        <div className="navTitle">Operación</div>

                        <SidebarLink
                            to="/admin"
                            icon={<span style={{ fontWeight: 900 }}>◼</span>}
                            label="Dashboard"
                            hint="Resumen general"
                        />
                        <SidebarLink
                            to="/admin/participants"
                            icon={<span style={{ fontWeight: 900 }}>👥</span>}
                            label="Participantes"
                            hint="Altas, búsqueda, folios"
                        />
                        <SidebarLink
                            to="/admin/sessions"
                            icon={<span style={{ fontWeight: 900 }}>🗓</span>}
                            label="Sesiones"
                            hint="Conferencias y talleres"
                        />
                        <SidebarLink
                            to="/admin/access"
                            icon={<span style={{ fontWeight: 900 }}>🔒</span>}
                            label="Accesos"
                            hint="Paquetes → talleres"
                        />
                    </div>

                    <div className="navGroup" style={{ marginTop: 12 }}>
                        <div className="navTitle">Cuenta</div>

                        <button
                            className="btnGhost"
                            style={{ width: "100%" }}
                            onClick={() => {
                                clearAuth();
                                nav("/portal/login", { replace: true });
                            }}
                        >
                            Cerrar sesión
                        </button>
                    </div>
                </aside>

                <main className="adminMain">
                    <div className="topbar">
                        <div className="topbarTitle">
                            <h1>{title}</h1>
                            <p>Congreso Proxy 2026 · Operación interna (Admin)</p>
                        </div>

                        <div className="topbarRight">
                            <input className="search" placeholder="Buscar por folio, nombre, correo…" />
                            <button className="btn" onClick={() => nav("/admin/participants/new")}>
                                Nuevo
                            </button>
                        </div>
                    </div>

                    <Outlet />
                </main>
            </div>
        </div>
    );
}
