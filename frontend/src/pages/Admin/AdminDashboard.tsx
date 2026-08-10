import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { HiBadgeCheck, HiOutlineCamera, HiOutlineCash, HiOutlineClipboardList, HiOutlineClock, HiOutlineDownload, HiOutlineUserAdd, HiUserGroup } from "react-icons/hi";
import { api, ApiError } from "../../lib/apiClient";

const statConfig = [
    { key: "totalRegistrations", label: "Solicitudes", help: "Total de registros", icon: HiUserGroup, color: "#1769aa" },
    { key: "pendingContact", label: "Pendientes", help: "Por contactar", icon: HiOutlineClock, color: "#d18a1c" },
    { key: "paymentPending", label: "Pagos", help: "Pendientes o en revisión", icon: HiOutlineCash, color: "#3975b8" },
    { key: "confirmed", label: "Confirmados", help: "Con acceso activo", icon: HiBadgeCheck, color: "#168152" },
] as const;

export default function AdminDashboard() {
    const summary = useQuery({ queryKey: ["dashboard-summary"], queryFn: api.dashboard, refetchInterval: 30_000 });
    const maxPackage = Math.max(1, ...(summary.data?.packageDistribution.map((item) => item.count) ?? [1]));

    return (
        <div className="adminPage">
            {summary.isError && <div className="adminAlert adminAlert--error">{summary.error instanceof ApiError ? summary.error.message : "No se pudo cargar el resumen."}</div>}
            <section className="adminStats" aria-label="Estadísticas generales">
                {statConfig.map((item) => {
                    const Icon = item.icon;
                    return <article key={item.key} className="adminStat" style={{ "--stat-color": item.color } as React.CSSProperties}><div className="adminStat__top"><span>{item.label}</span><div className="adminStat__icon"><Icon /></div></div><strong>{summary.isLoading ? "…" : summary.data?.[item.key] ?? 0}</strong><small>{item.help}</small></article>;
                })}
            </section>

            <div className="adminGrid2">
                <section className="adminPanel">
                    <header className="adminPanel__header"><div><h2>Acciones rápidas</h2><p>Atajos para la operación diaria.</p></div></header>
                    <div className="quickActions">
                        <Link className="quickAction" to="/admin/participants/new"><span><HiOutlineUserAdd /></span><div><b>Registrar participante</b><small>Alta manual y pago</small></div></Link>
                        <Link className="quickAction" to="/admin/sessions"><span><HiOutlineClipboardList /></span><div><b>Nueva asistencia</b><small>Abrir una sesión</small></div></Link>
                        <Link className="quickAction" to="/admin/scanner"><span><HiOutlineCamera /></span><div><b>Escanear QR</b><small>Cámara o folio</small></div></Link>
                        <button className="quickAction" type="button" onClick={() => void api.badges.downloadBatch()}><span><HiOutlineDownload /></span><div><b>Descargar carnets</b><small>PDF carta para impresión</small></div></button>
                    </div>
                </section>

                <section className="adminPanel">
                    <header className="adminPanel__header"><div><h2>Distribución por paquete</h2><p>{summary.data?.badges ?? 0} carnets activos · {summary.data?.attendanceRecords ?? 0} asistencias</p></div></header>
                    <div className="distribution">
                        {summary.data?.packageDistribution.map((item) => <div className="distribution__row" key={item.packageId}><b>{item.name}</b><div className="distribution__track"><span style={{ width: `${(item.count / maxPackage) * 100}%`, background: item.color }} /></div><strong>{item.count}</strong></div>)}
                        {!summary.isLoading && !summary.data?.packageDistribution.length && <div className="emptyState" style={{ padding: 20 }}><p>Aún no hay registros.</p></div>}
                    </div>
                </section>
            </div>

            {summary.data?.openSession && (
                <section className="activeSession" style={{ marginTop: 16 }}>
                    <div className="activeSession__left"><div className="activeSession__pulse"><HiOutlineCamera /></div><div><h3>{summary.data.openSession.name}</h3><p>Asistencia abierta · {summary.data.openSession._count?.records ?? 0} registros</p></div></div>
                    <Link className="adminButton adminButton--success" to="/admin/scanner">Abrir escáner</Link>
                </section>
            )}
        </div>
    );
}