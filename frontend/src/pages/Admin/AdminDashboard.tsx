import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import {
    HiBadgeCheck,
    HiOutlineCamera,
    HiOutlineCash,
    HiOutlineClipboardList,
    HiOutlineClock,
    HiOutlineDownload,
    HiOutlineUserAdd,
    HiUserGroup,
} from "react-icons/hi";

import { api, ApiError } from "../../lib/apiClient";
import "./AdminDashboard.css";

const statConfig = [
    {
        key: "totalRegistrations",
        label: "Solicitudes",
        icon: HiUserGroup,
        color: "#1769aa",
    },
    {
        key: "pendingContact",
        label: "Pendientes",
        icon: HiOutlineClock,
        color: "#d18a1c",
    },
    {
        key: "paymentPending",
        label: "Pagos",
        icon: HiOutlineCash,
        color: "#3975b8",
    },
    {
        key: "confirmed",
        label: "Confirmados",
        icon: HiBadgeCheck,
        color: "#168152",
    },
] as const;

export default function AdminDashboard() {
    const summary = useQuery({
        queryKey: ["dashboard-summary"],
        queryFn: api.dashboard,
        refetchInterval: 30_000,
    });

    const maxPackage = Math.max(
        1,
        ...(summary.data?.packageDistribution.map(
            (item) => item.count
        ) ?? [1])
    );

    const errorMessage =
        summary.error instanceof ApiError
            ? summary.error.message
            : "No se pudo cargar el resumen.";

    return (
        <div className="adminPage">
            {/* Error */}
            {summary.isError && (
                <div
                    className="adminAlert adminAlert--error"
                    role="alert"
                >
                    {errorMessage}
                </div>
            )}

            {/* Sesión activa */}
            {summary.data?.openSession && (
                <section className="activeSession dashboardActiveSession">
                    <div className="activeSession__left">
                        <div className="activeSession__pulse">
                            <HiOutlineCamera />
                        </div>

                        <div>
                            <div className="dashboardLiveLabel">
                                <span />
                                En curso
                            </div>

                            <h3>
                                {summary.data.openSession.name}
                            </h3>

                            <p>
                                {summary.data.openSession._count?.records ?? 0}{" "}
                                asistencias registradas
                            </p>
                        </div>
                    </div>

                    <Link
                        className="adminButton adminButton--success"
                        to="/admin/scanner"
                    >
                        <HiOutlineCamera />
                        <span>Escanear</span>
                    </Link>
                </section>
            )}

            {/* Métricas */}
            <section
                className="adminStats"
                aria-label="Resumen general"
            >
                {statConfig.map((item) => {
                    const Icon = item.icon;
                    const value = summary.data?.[item.key] ?? 0;

                    return (
                        <article
                            key={item.key}
                            className="adminStat"
                            style={
                                {
                                    "--stat-color": item.color,
                                } as React.CSSProperties
                            }
                        >
                            <div className="adminStat__top">
                                <span>{item.label}</span>

                                <div
                                    className="adminStat__icon"
                                    aria-hidden="true"
                                >
                                    <Icon />
                                </div>
                            </div>

                            {summary.isLoading ? (
                                <div
                                    className="adminStat__skeleton"
                                    aria-label="Cargando"
                                />
                            ) : (
                                <strong>{value}</strong>
                            )}
                        </article>
                    );
                })}
            </section>

            <div className="adminGrid2">
                {/* Distribución por paquete */}
                <section className="adminPanel">
                    <header className="adminPanel__header">
                        <div>
                            <h2>Paquetes</h2>
                            <p>
                                Distribución de participantes registrados
                            </p>
                        </div>

                        {!summary.isLoading && (
                            <span className="dashboardPanelMeta">
                                {summary.data?.badges ?? 0} carnets
                            </span>
                        )}
                    </header>

                    {summary.isLoading ? (
                        <div className="distribution">
                            {[1, 2, 3].map((item) => (
                                <div
                                    className="distribution__skeleton"
                                    key={item}
                                />
                            ))}
                        </div>
                    ) : summary.data?.packageDistribution.length ? (
                        <div className="distribution">
                            {summary.data.packageDistribution.map(
                                (item) => {
                                    const percentage =
                                        (item.count / maxPackage) * 100;

                                    return (
                                        <div
                                            className="distribution__row"
                                            key={item.packageId}
                                        >
                                            <b>{item.name}</b>

                                            <div
                                                className="distribution__track"
                                                role="progressbar"
                                                aria-label={`${item.name}: ${item.count}`}
                                                aria-valuenow={item.count}
                                                aria-valuemin={0}
                                                aria-valuemax={maxPackage}
                                            >
                                                <span
                                                    style={{
                                                        width: `${percentage}%`,
                                                        background: item.color,
                                                    }}
                                                />
                                            </div>

                                            <strong>{item.count}</strong>
                                        </div>
                                    );
                                }
                            )}
                        </div>
                    ) : (
                        <div className="dashboardEmpty">
                            Aún no hay registros.
                        </div>
                    )}
                </section>

                {/* Acciones rápidas */}
                <section className="adminPanel">
                    <header className="adminPanel__header">
                        <div>
                            <h2>Acciones rápidas</h2>
                            <p>Operaciones frecuentes</p>
                        </div>
                    </header>

                    <div className="quickActions">
                        <Link
                            className="quickAction quickAction--primary"
                            to="/admin/participants/new"
                        >
                            <span>
                                <HiOutlineUserAdd />
                            </span>

                            <div>
                                <b>Registrar</b>
                                <small>Nuevo participante</small>
                            </div>
                        </Link>

                        <Link
                            className="quickAction"
                            to="/admin/scanner"
                        >
                            <span>
                                <HiOutlineCamera />
                            </span>

                            <div>
                                <b>Escanear</b>
                                <small>QR o folio</small>
                            </div>
                        </Link>

                        <Link
                            className="quickAction"
                            to="/admin/sessions"
                        >
                            <span>
                                <HiOutlineClipboardList />
                            </span>

                            <div>
                                <b>Sesiones</b>
                                <small>Asistencias</small>
                            </div>
                        </Link>

                        <button
                            className="quickAction"
                            type="button"
                            onClick={() =>
                                void api.badges.downloadBatch()
                            }
                        >
                            <span>
                                <HiOutlineDownload />
                            </span>

                            <div>
                                <b>Carnets</b>
                                <small>Descargar PDF</small>
                            </div>
                        </button>
                    </div>
                </section>
            </div>
        </div>
    );
}