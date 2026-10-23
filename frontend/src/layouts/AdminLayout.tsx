import { useState } from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import {
    HiCog,
    HiLogout,
    HiMenu,
    HiOutlineCamera,
    HiOutlineAcademicCap,
    HiOutlineCash,
    HiOutlineClipboardList,
    HiOutlineOfficeBuilding,
    HiOutlineUserCircle,
    HiOutlineUserAdd,
    HiShieldCheck,
    HiUserGroup,
    HiX,
} from "react-icons/hi";

import SidebarLink from "../components/Admin/SidebarLink";
import AdminLoadingOverlay from "../components/Admin/AdminLoadingOverlay";
import { useAuth } from "../context/AuthContext";
import type { Permission } from "../lib/types";
import "../pages/Admin/Admin.css";
import "./AdminLayout.css";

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
        return ["Configuración", "Precios de paquetes"];
    }
    if (path.includes("workshops")) return ["Talleres", "Catálogo y capacidad"];
    if (path.includes("visits")) return ["Visitas", "Visitas industriales"];
    if (path.includes("financials")) return ["Financieros", "Ingresos y movimientos"];
    if (path.includes("users")) return ["Usuarios y permisos", "Administración de accesos"];
    if (path.includes("profile")) return ["Perfil", "Información de la cuenta"];

    return ["Registros", "Participantes"];
}

export default function AdminLayout() {
    const { pathname } = useLocation();
    const navigate = useNavigate();
    const { logout, user } = useAuth();

    const [menuOpen, setMenuOpen] = useState(false);
    const [notice, setNotice] = useState<string | null>(null);

    const [title, subtitle] = pageTitle(pathname);

    const closeMenu = () => setMenuOpen(false);
    const can = (permission: Permission) => Boolean(user?.permissions.includes(permission));
    const locked = () => { setNotice("Tu cuenta no tiene acceso a esta sección."); window.setTimeout(() => setNotice(null), 3200); };

    const handleLogout = async () => {
        await logout();
        navigate("/admin/login", { replace: true });
    };

    return (
        <div className="adminApp">
            <AdminLoadingOverlay />
            {notice && <div className="adminAccessNotice" role="status">{notice}</div>}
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
                        locked={!can("REGISTRATIONS_READ")}
                        onLocked={locked}
                    />

                    <SidebarLink
                        to="/admin/sessions"
                        icon={<HiOutlineClipboardList />}
                        label="Asistencias"
                        onClick={closeMenu}
                        locked={!can("ATTENDANCE_MANAGE")}
                        onLocked={locked}
                    />

                    <SidebarLink
                        to="/admin/scanner"
                        icon={<HiOutlineCamera />}
                        label="Escáner"
                        onClick={closeMenu}
                        locked={!can("SCANNER_USE")}
                        onLocked={locked}
                    />

                    <SidebarLink to="/admin/workshops" icon={<HiOutlineAcademicCap />} label="Talleres" onClick={closeMenu} locked={!can("ACTIVITIES_MANAGE")} onLocked={locked} />
                    <SidebarLink to="/admin/visits" icon={<HiOutlineOfficeBuilding />} label="Visitas" onClick={closeMenu} locked={!can("ACTIVITIES_MANAGE")} onLocked={locked} />
                    <SidebarLink to="/admin/financials" icon={<HiOutlineCash />} label="Financieros" onClick={closeMenu} locked={!can("FINANCIALS_VIEW")} onLocked={locked} />

                    <SidebarLink
                        to="/admin/settings"
                        icon={<HiCog />}
                        label="Configuración"
                        onClick={closeMenu}
                        locked={!can("SETTINGS_MANAGE")}
                        onLocked={locked}
                    />
                    <SidebarLink to="/admin/users" icon={<HiShieldCheck />} label="Usuarios" onClick={closeMenu} locked={!can("USERS_MANAGE")} onLocked={locked} />
                    <SidebarLink to="/admin/profile" icon={<HiOutlineUserCircle />} label="Perfil" onClick={closeMenu} />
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

                    {can("REGISTRATIONS_WRITE") &&
                        pathname === "/admin/participants" && (
                            <div className="adminLayoutTopbar__actions">
                                <button
                                    type="button"
                                    className="adminLayoutTopbar__newButton"
                                    onClick={() =>
                                        navigate("/admin/participants/new")
                                    }
                                    aria-label="Agregar participante"
                                >
                                    <HiOutlineUserAdd />
                                    <span>Agregar</span>
                                </button>
                            </div>
                        )}
                </header>

                <Outlet />
            </main>
        </div>
    );
}
