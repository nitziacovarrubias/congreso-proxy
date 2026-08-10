import { useState } from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import { HiBadgeCheck, HiChartPie, HiLogout, HiMenu, HiOutlineCamera, HiOutlineClipboardList, HiOutlineUserAdd, HiUserGroup, HiX } from "react-icons/hi";
import SidebarLink from "../components/Admin/SidebarLink";
import { useAuth } from "../context/AuthContext";
import "../pages/Admin/Admin.css";

function pageTitle(path: string) {
    if (path.includes("participants/new")) return ["Nuevo participante", "Alta manual y pago"];
    if (path.includes("participants")) return ["Registros", "Solicitudes y participantes"];
    if (path.includes("scanner")) return ["Escáner QR", "Control de acceso en vivo"];
    if (path.includes("sessions")) return ["Asistencias", "Apertura, cierre y consulta"];
    if (path.includes("badges")) return ["Carnets", "Impresión y fondos por paquete"];
    return ["Dashboard", "Resumen operativo"];
}

export default function AdminLayout() {
    const { pathname } = useLocation();
    const navigate = useNavigate();
    const { user, logout } = useAuth();
    const [menuOpen, setMenuOpen] = useState(false);
    const [title, subtitle] = pageTitle(pathname);

    const close = () => setMenuOpen(false);
    return (
        <div className="adminApp">
            <button type="button" className={`adminBackdrop ${menuOpen ? "is-open" : ""}`} aria-label="Cerrar navegación" onClick={close} />
            <aside className={`adminSidebar ${menuOpen ? "is-open" : ""}`}>
                <div className="brandRow"><img className="brandLogo" src="/logo.png" alt="PROXY" /><div className="brandText"><div className="brandTitle">PROXY 2026</div><div className="brandSub">{user?.email}</div></div><button className="sidebarClose iconButton" onClick={close} aria-label="Cerrar menú"><HiX /></button></div>
                <nav className="navGroup" onClick={close}>
                    <div className="navTitle">Operación</div>
                    <SidebarLink to="/admin" icon={<HiChartPie />} label="Dashboard" hint="Resumen" />
                    <SidebarLink to="/admin/participants" icon={<HiUserGroup />} label="Registros" hint="Solicitudes y pagos" />
                    <SidebarLink to="/admin/sessions" icon={<HiOutlineClipboardList />} label="Asistencias" hint="Sesiones" />
                    <SidebarLink to="/admin/scanner" icon={<HiOutlineCamera />} label="Escáner" hint="QR y folio" />
                    <SidebarLink to="/admin/badges" icon={<HiBadgeCheck />} label="Carnets" hint="Descargas y fondos" />
                </nav>
                <div className="adminSidebar__footer"><span>Sesión protegida</span><button type="button" onClick={() => void logout().then(() => navigate("/admin/login", { replace: true }))}><HiLogout /> Cerrar sesión</button></div>
            </aside>
            <main className="adminMain">
                <header className="topbar">
                    <div className="topbarTitle"><button className="mobileMenu iconButton" onClick={() => setMenuOpen(true)} aria-label="Abrir menú"><HiMenu /></button><div><h1>{title}</h1><p>{subtitle}</p></div></div>
                    <button className="adminButton" onClick={() => navigate("/admin/participants/new")}><HiOutlineUserAdd /> <span>Nuevo</span></button>
                </header>
                <Outlet />
            </main>
        </div>
    );
}