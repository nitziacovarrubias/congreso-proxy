import { useState } from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import {
    HiCog,
    HiLogout,
    HiMenu,
    HiOutlineCamera,
    HiOutlineClipboardList,
    HiOutlineUserAdd,
    HiUserGroup,
    HiX,
} from "react-icons/hi";

import SidebarLink from "../components/Admin/SidebarLink";
import AdminLoadingOverlay from "../components/Admin/AdminLoadingOverlay";
import { useAuth } from "../context/AuthContext";
import "../pages/Admin/Admin.css";
import "./AdminLayout.css";
import { Helmet } from "react-helmet-async";

function pageTitle(path: string) {
    if (path.includes("participants/new")) {
        return ["Nuevo participante", "Registro manual"];
    }

    if (path.includes("participants")) {
        return ["Registros", "Participantes"];
    }

    if (path.includes("scanner")) {
        return ["Escáner", "Control de acceso"];
    }

    if (path.includes("sessions")) {
        return ["Asistencias", "Sesiones"];
    }

    if (path.includes("settings")) {
        return ["Configuración", "Paquetes y carnets"];
    }

    return ["Registros", "Participantes"];
}

export default function AdminLayout() {
    const { pathname } = useLocation();
    const navigate = useNavigate();
    const { logout } = useAuth();

    const [menuOpen, setMenuOpen] = useState(false);

    const [title, subtitle] = pageTitle(pathname);

    const closeMenu = () => setMenuOpen(false);

    const handleLogout = async () => {
        await logout();
        navigate("/admin/login", { replace: true });
    };

    return (
        <>
            <Helmet>
                <title>Panel administrativo | Congreso PROXY</title>
                <meta name="robots" content="noindex, nofollow" />
            </Helmet>
            <div className="adminApp">
                <AdminLoadingOverlay />
                {/* Mobile backdrop */}
                <button
                    type="button"
                    className={`adminBackdrop ${menuOpen ? "is-open" : ""}`}
                    aria-label="Cerrar navegación"
                    onClick={closeMenu}
                />

                {/* Sidebar */}
                <aside
                    className={`adminSidebar ${menuOpen ? "is-open" : ""}`}
                    aria-label="Navegación principal"
                >
                    {/* Brand */}
                    <div className="brandRow">
                        <img
                            className="brandLogo"
                            src="/logo.png"
                            alt="PROXY"
                        />

                        <div className="brandText">
                            <div className="brandTitle">PROXY</div>
                        </div>

                        <button
                            type="button"
                            className="sidebarClose iconButton"
                            onClick={closeMenu}
                            aria-label="Cerrar menú"
                        >
                            <HiX />
                        </button>
                    </div>

                    {/* Navigation */}
                    <nav
                        className="adminSidebar__nav"
                        aria-label="Secciones administrativas"
                    >
                        <SidebarLink
                            to="/admin/participants"
                            icon={<HiUserGroup />}
                            label="Registros"
                            onClick={closeMenu}
                        />

                        <SidebarLink
                            to="/admin/sessions"
                            icon={<HiOutlineClipboardList />}
                            label="Asistencias"
                            onClick={closeMenu}
                        />

                        <SidebarLink
                            to="/admin/scanner"
                            icon={<HiOutlineCamera />}
                            label="Escáner"
                            onClick={closeMenu}
                        />

                        <SidebarLink
                            to="/admin/settings"
                            icon={<HiCog />}
                            label="Configuración"
                            onClick={closeMenu}
                        />
                    </nav>

                    {/* User actions */}
                    <div className="adminSidebar__footer">
                        <button
                            type="button"
                            className="sidebarLogout"
                            aria-label="Cerrar sesión"
                            data-tooltip="Cerrar sesión"
                            onClick={() => void handleLogout()}
                        >
                            <HiLogout />
                            <span>Cerrar sesión</span>
                        </button>
                    </div>
                </aside>

                {/* Main */}
                <main className="adminMain">
                    <header className="adminLayoutTopbar">
                        <div className="adminLayoutTopbar__left">

                            <button
                                type="button"
                                className="mobileMenu iconButton adminLayoutTopbar__menuButton"
                                onClick={() => setMenuOpen(true)}
                                aria-label="Abrir menú"
                            >
                                <HiMenu />
                            </button>

                            <div className="adminLayoutTopbar__titleBlock">
                                <span className="adminLayoutTopbar__eyebrow">
                                    PANEL DE CONTROL
                                </span>

                                <h1 className="adminLayoutTopbar__title">
                                    {title}
                                </h1>

                                <p className="adminLayoutTopbar__subtitle">
                                    {subtitle}
                                </p>
                            </div>

                        </div>

                        <div className="adminLayoutTopbar__actions">
                            <button
                                type="button"
                                className="adminLayoutTopbar__newButton"
                                onClick={() =>
                                    navigate("/admin/participants/new")
                                }
                            >
                                <HiOutlineUserAdd />
                                <span>Nuevo participante</span>
                            </button>
                        </div>
                    </header>

                    <Outlet />
                </main>
            </div>
        </>
    );
}
