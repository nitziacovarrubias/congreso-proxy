import { useMemo, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import {
    FiAlertCircle, FiCalendar, FiCamera, FiClock, FiDownload,
    FiEdit3, FiEye, FiLoader, FiMapPin, FiPlay, FiPlus,
    FiSearch, FiTool, FiUser, FiX,
} from "react-icons/fi";
import Modal from "../../components/Admin/Modal";
import Table from "../../components/Admin/Table";
import { api, ApiError } from "../../lib/apiClient";
import type { AttendanceSession, AttendanceType } from "../../lib/types";
import "./AdminSessions.css";

const timeZone = "America/Hermosillo";
const attendanceTypes: AttendanceType[] = ["EVENT", "WORKSHOP", "VISIT"];
const typeInfo = {
    EVENT: { title: "Evento general", singular: "evento", icon: FiCalendar },
    WORKSHOP: { title: "Talleres", singular: "taller", icon: FiTool },
    VISIT: { title: "Visitas", singular: "visita", icon: FiMapPin },
};

function format(value: string) {
    return new Intl.DateTimeFormat("es-MX", {
        dateStyle: "medium", timeStyle: "short", timeZone,
    }).format(new Date(value));
}
function time(value: string) {
    return new Intl.DateTimeFormat("es-MX", {
        hour: "2-digit", minute: "2-digit", timeZone,
    }).format(new Date(value));
}
function dayKey(value: string) {
    const parts = new Intl.DateTimeFormat("en-CA", {
        year: "numeric", month: "2-digit", day: "2-digit", timeZone,
    }).formatToParts(new Date(value));
    const get = (type: Intl.DateTimeFormatPartTypes) => parts.find((item) => item.type === type)?.value ?? "";
    return `${get("year")}-${get("month")}-${get("day")}`;
}
function dayLabel(value: string) {
    const label = new Intl.DateTimeFormat("es-MX", {
        weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone,
    }).format(new Date(value));
    return label[0]?.toUpperCase() + label.slice(1);
}
function errorMessage(reason: unknown, fallback: string) {
    return reason instanceof ApiError ? reason.message : fallback;
}
type RecordRow = {
    id: string; scannedAt: string; source: string;
    registration: { folio: string; firstName: string; lastName: string; secondLastName?: string | null; packageNameSnapshot: string };
    scannedByAdmin?: { fullName: string; email: string } | null;
};
const emptyForm = { name: "", description: "", type: "EVENT" as AttendanceType, activityId: "", responsibleName: "" };

export default function AdminSessions() {
    const client = useQueryClient();
    const busy = useRef(false);
    const sessions = useQuery({ queryKey: ["attendance-sessions"], queryFn: api.attendance.list, refetchInterval: 15_000 });
    const activities = useQuery({ queryKey: ["activities", "attendance"], queryFn: () => api.activities.list(undefined, true) });
    const [mobileType, setMobileType] = useState<AttendanceType>("EVENT");
    const [newOpen, setNewOpen] = useState(false);
    const [form, setForm] = useState(emptyForm);
    const [selected, setSelected] = useState<AttendanceSession | null>(null);
    const [closeTarget, setCloseTarget] = useState<AttendanceSession | null>(null);
    const [search, setSearch] = useState("");
    const [q, setQ] = useState("");
    const [loading, setLoading] = useState(false);
    const [createError, setCreateError] = useState<string | null>(null);
    const [closeError, setCloseError] = useState<string | null>(null);
    const selectedSession = sessions.data?.find((item) => item.id === selected?.id) ?? selected;
    const records = useQuery({
        queryKey: ["attendance-records", selected?.id, q],
        queryFn: () => api.attendance.records(selected!.id, q), enabled: Boolean(selected),
    });
    const recordRows = records.data?.items as RecordRow[] | undefined;
    const openSessions = sessions.data?.filter((item) => item.status === "OPEN") ?? [];
    const byTypeAndDay = useMemo(() => {
        const result = {} as Record<AttendanceType, Array<{ date: string; items: AttendanceSession[] }>>;
        for (const type of attendanceTypes) {
            const groups = new Map<string, { date: string; items: AttendanceSession[] }>();
            for (const session of sessions.data?.filter((item) => item.type === type) ?? []) {
                const key = dayKey(session.startedAt);
                const group = groups.get(key) ?? { date: session.startedAt, items: [] };
                group.items.push(session);
                groups.set(key, group);
            }
            result[type] = [...groups.values()]
                .map((group) => ({ ...group, items: group.items.sort((a, b) => +new Date(b.startedAt) - +new Date(a.startedAt)) }))
                .sort((a, b) => +new Date(b.date) - +new Date(a.date));
        }
        return result;
    }, [sessions.data]);

    const create = async (event: React.FormEvent) => {
        event.preventDefault();
        if (busy.current) return;
        busy.current = true;
        setLoading(true);
        setCreateError(null);
        try {
            await api.attendance.create({ ...form, description: form.description || undefined, activityId: form.type === "EVENT" ? null : form.activityId || null });
            setNewOpen(false);
            setForm(emptyForm);
            await client.invalidateQueries({ queryKey: ["attendance-sessions"] });
        } catch (reason) {
            setCreateError(errorMessage(reason, "No se pudo iniciar la asistencia."));
        } finally {
            busy.current = false;
            setLoading(false);
        }
    };
    const close = async () => {
        if (!closeTarget || busy.current) return;
        busy.current = true;
        setLoading(true);
        setCloseError(null);
        try {
            await api.attendance.close(closeTarget.id);
            setCloseTarget(null);
            await client.invalidateQueries({ queryKey: ["attendance-sessions"] });
        } catch (reason) {
            setCloseError(errorMessage(reason, "No se pudo cerrar la asistencia."));
        } finally {
            busy.current = false;
            setLoading(false);
        }
    };
    const cancelCreate = () => { if (!busy.current) setNewOpen(false); };
    const cancelClose = () => { if (!busy.current) setCloseTarget(null); };
    const openCreate = (type: AttendanceType) => {
        setForm((current) => ({ ...current, type, activityId: "" }));
        setCreateError(null);
        setNewOpen(true);
    };

    return (
        <div className="adminPage adminSessions">
            <section className={`activeSessionsBar${openSessions.length ? " is-open" : ""}`} aria-label="Asistencias abiertas">
                <div className="activeSessionsBar__info">
                    <FiCalendar aria-hidden="true" />
                    <div><span>ABIERTAS</span><strong>{sessions.data ? openSessions.length : "—"}</strong></div>
                </div>
                {openSessions.length > 0 && (
                    <Link className="activeSessionsBar__scanner" to="/admin/scanner" aria-label="Abrir escáner">
                        <FiCamera aria-hidden="true" /><span>Escáner</span>
                    </Link>
                )}
            </section>
            {sessions.isError && (
                <div className="adminSessions__error" role="alert">
                    <FiAlertCircle aria-hidden="true" /><span>{errorMessage(sessions.error, "No se pudieron cargar las asistencias.")}</span>
                    <button type="button" disabled={sessions.isFetching} onClick={() => void sessions.refetch()}>Reintentar</button>
                </div>
            )}
            <div className="attendanceTabs" role="group" aria-label="Tipos de asistencia">
                {attendanceTypes.map((type) => {
                    const Icon = typeInfo[type].icon;
                    return <button key={type} type="button" className={mobileType === type ? "is-active" : ""}
                        aria-pressed={mobileType === type} onClick={() => setMobileType(type)}>
                        <Icon aria-hidden="true" /><span>{typeInfo[type].title}</span>
                    </button>;
                })}
            </div>
            <div className="attendanceColumns">
                {attendanceTypes.map((type) => {
                    const Icon = typeInfo[type].icon;
                    return (
                        <section key={type} className={`attendanceColumn${mobileType === type ? " is-mobile-active" : ""}`} aria-labelledby={`attendance-heading-${type}`}>
                            <header className="attendanceColumn__header">
                                <div><Icon aria-hidden="true" /><h2 id={`attendance-heading-${type}`}>{typeInfo[type].title}</h2>
                                    <span>{sessions.data?.filter((item) => item.type === type).length ?? 0}</span>
                                </div>
                                <button type="button" className="attendanceAddButton" onClick={() => openCreate(type)}
                                    aria-label={`Nueva asistencia de ${typeInfo[type].singular}`} title="Nueva asistencia"><FiPlus aria-hidden="true" /></button>
                            </header>
                            <div className="attendanceDays">
                                {byTypeAndDay[type]?.map((group) => (
                                    <section className="attendanceDay" key={dayKey(group.date)}>
                                        <h3><FiCalendar aria-hidden="true" />{dayLabel(group.date)}</h3>
                                        <div className="attendanceDay__sessions">
                                            {group.items.map((session) => (
                                                <article className={`attendanceSession ${session.status === "OPEN" ? "is-open" : "is-closed"}`} key={session.id} aria-label={session.name}>
                                                    <div className="attendanceSession__main">
                                                        <div className="attendanceSession__info">
                                                            <span className="attendanceSession__status">
                                                                {session.status === "OPEN" ? <FiPlay aria-hidden="true" /> : <FiX aria-hidden="true" />}
                                                                {session.status === "OPEN" ? "Abierta" : "Cerrada"}
                                                            </span>
                                                            <h4>{session.name}</h4>
                                                            {session.activity?.name && session.activity.name !== session.name && <p className="attendanceSession__activity">{session.activity.name}</p>}
                                                        </div>
                                                        <div className="attendanceSession__total" aria-label={`Total de asistencias: ${session._count?.records ?? 0}`}>
                                                            <span>TOTAL</span><strong>{session._count?.records ?? 0}</strong>
                                                        </div>
                                                    </div>
                                                    <div className="attendanceSession__meta">
                                                        <span title={format(session.startedAt)}><FiClock aria-hidden="true" />{time(session.startedAt)}</span>
                                                        <span title={session.responsibleName}><FiUser aria-hidden="true" />{session.responsibleName}</span>
                                                    </div>
                                                    <div className="attendanceSession__actions">
                                                        <button type="button" onClick={() => { setSelected(session); setSearch(""); setQ(""); }}><FiEye aria-hidden="true" /><span>Ver</span></button>
                                                        <a href={api.attendance.exportUrl(session.id)}><FiDownload aria-hidden="true" /><span>Excel</span></a>
                                                        {session.status === "OPEN" && <button type="button" className="is-danger" onClick={() => { setCloseError(null); setCloseTarget(session); }}><FiX aria-hidden="true" /><span>Cerrar</span></button>}
                                                    </div>
                                                </article>
                                            ))}
                                        </div>
                                    </section>
                                ))}
                                {sessions.isLoading && <div className="attendanceEmpty" role="status"><FiLoader className="attendanceSpinner" aria-hidden="true" />Cargando…</div>}
                                {!sessions.isLoading && !sessions.isError && !byTypeAndDay[type]?.length && <div className="attendanceEmpty"><Icon aria-hidden="true" /><span>Sin asistencias.</span></div>}
                            </div>
                        </section>
                    );
                })}
            </div>
            <Modal open={newOpen} title="Nueva asistencia" onClose={cancelCreate} wide>
                <form className="attendanceCreateForm" onSubmit={create}>
                    {createError && <div className="adminSessions__error attendanceCreateForm__error" role="alert"><FiAlertCircle aria-hidden="true" /><span>{createError}</span></div>}
                    <label className="adminField"><span>Tipo *</span>
                        <select className="adminSelect" value={form.type} disabled={loading} onChange={(event) => setForm({ ...form, type: event.target.value as AttendanceType, activityId: "" })}>
                            <option value="EVENT">Evento general</option><option value="WORKSHOP">Taller</option><option value="VISIT">Visita</option>
                        </select>
                    </label>
                    {form.type !== "EVENT" && <label className="adminField"><span>{form.type === "WORKSHOP" ? "Taller" : "Visita"} *</span>
                        <select className="adminSelect" required value={form.activityId} disabled={loading || activities.isLoading || activities.isError} onChange={(event) => setForm({ ...form, activityId: event.target.value })}>
                            <option value="">{activities.isLoading ? "Cargando…" : "Seleccionar"}</option>
                            {activities.data?.filter((item) => item.type === form.type && item.isActive).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
                        </select>
                    </label>}
                    {form.type !== "EVENT" && activities.isError && <div className="adminSessions__error attendanceCreateForm__error" role="alert">
                        <FiAlertCircle aria-hidden="true" /><span>No se pudieron cargar las actividades.</span>
                        <button type="button" disabled={activities.isFetching || loading} onClick={() => void activities.refetch()}>Reintentar</button>
                    </div>}
                    <label className="adminField"><span>Nombre *</span><input className="adminInput" value={form.name} disabled={loading}
                        onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="Ej. Entrada día 1" required minLength={3} /></label>
                    <label className="adminField"><span>Responsable *</span><input className="adminInput" value={form.responsibleName} disabled={loading}
                        onChange={(event) => setForm({ ...form, responsibleName: event.target.value })} required minLength={2} /></label>
                    <label className="adminField adminField--wide"><span>Descripción</span><textarea className="adminTextarea" value={form.description} disabled={loading}
                        onChange={(event) => setForm({ ...form, description: event.target.value })} /></label>
                    <div className="attendanceDialogActions">
                        <button type="button" className="attendanceButton attendanceButton--ghost" disabled={loading} onClick={cancelCreate}>Cancelar</button>
                        <button type="submit" className="attendanceButton attendanceButton--start" disabled={loading || (form.type !== "EVENT" && (activities.isLoading || activities.isError))}>
                            {loading ? <FiLoader className="attendanceSpinner" aria-hidden="true" /> : <FiPlay aria-hidden="true" />}{loading ? "Iniciando…" : "Iniciar"}
                        </button>
                    </div>
                </form>
            </Modal>
            <Modal open={Boolean(closeTarget)} title="Cerrar asistencia" onClose={cancelClose}>
                <div className="attendanceClosePrompt">
                    <div className="attendanceClosePrompt__icon"><FiX aria-hidden="true" /></div>
                    <p>¿Cerrar la asistencia <strong>{closeTarget?.name}</strong>?</p>
                    <small>Se conservarán las asistencias registradas.</small>
                </div>
                {closeError && <div className="adminSessions__error" role="alert"><FiAlertCircle aria-hidden="true" /><span>{closeError}</span></div>}
                <div className="attendanceDialogActions">
                    <button type="button" className="attendanceButton attendanceButton--ghost" disabled={loading} onClick={cancelClose}>Cancelar</button>
                    <button type="button" className="attendanceButton attendanceButton--close" disabled={loading} onClick={() => void close()}>
                        {loading ? <FiLoader className="attendanceSpinner" aria-hidden="true" /> : <FiX aria-hidden="true" />}{loading ? "Cerrando…" : "Confirmar cierre"}
                    </button>
                </div>
            </Modal>
            <Modal open={Boolean(selected)} title={selectedSession?.name ?? "Asistencia"}
                description={selectedSession ? `${format(selectedSession.startedAt)} · ${selectedSession.responsibleName}` : undefined} onClose={() => setSelected(null)} wide>
                <div className="attendanceDetail">
                    <div className={`attendanceDetail__summary ${selectedSession?.status === "OPEN" ? "is-open" : "is-closed"}`}>
                        <span><FiCalendar aria-hidden="true" />{selectedSession?.status === "OPEN" ? "Abierta" : "Cerrada"}</span>
                        <span>TOTAL <strong>{selectedSession?._count?.records ?? 0}</strong></span>
                    </div>
                    <form className="attendanceDetail__toolbar" onSubmit={(event) => { event.preventDefault(); setQ(search.trim()); }}>
                        <div className="attendanceDetail__search"><FiSearch aria-hidden="true" />
                            <input className="adminInput" aria-label="Buscar por nombre, folio o paquete" placeholder="Nombre, folio o paquete" value={search} onChange={(event) => setSearch(event.target.value)} />
                        </div>
                        <button type="submit" className="attendanceButton attendanceButton--ghost"><FiSearch aria-hidden="true" /><span>Buscar</span></button>
                        {selected && <a className="attendanceButton attendanceButton--export" href={api.attendance.exportUrl(selected.id)}><FiDownload aria-hidden="true" />Excel</a>}
                    </form>
                    {records.isError && <div className="adminSessions__error" role="alert">
                        <FiAlertCircle aria-hidden="true" /><span>{errorMessage(records.error, "No se pudieron cargar los registros.")}</span>
                        <button type="button" disabled={records.isFetching} onClick={() => void records.refetch()}>Reintentar</button>
                    </div>}
                    <Table>
                        <table className="table attendanceRecordsTable" aria-label="Participantes registrados">
                            <thead><tr><th>Folio</th><th>Participante</th><th>Paquete</th><th>Fecha</th><th>Registro</th><th>Capturó</th></tr></thead>
                            <tbody>
                                {recordRows?.map((record) => <tr key={record.id}>
                                    <td><b>{record.registration.folio}</b></td>
                                    <td>{[record.registration.firstName, record.registration.lastName, record.registration.secondLastName].filter(Boolean).join(" ")}</td>
                                    <td>{record.registration.packageNameSnapshot}</td><td>{format(record.scannedAt)}</td>
                                    <td><span className="attendanceRecordSource">{record.source === "MANUAL" ? <FiEdit3 aria-hidden="true" /> : <FiCamera aria-hidden="true" />}{record.source === "MANUAL" ? "Manual" : "QR"}</span></td>
                                    <td>{record.scannedByAdmin?.fullName || "—"}</td>
                                </tr>)}
                                {records.isLoading && <tr><td colSpan={6} className="attendanceRecordsTable__empty"><span role="status">Cargando…</span></td></tr>}
                                {!records.isLoading && !records.isError && !recordRows?.length && <tr><td colSpan={6} className="attendanceRecordsTable__empty">Sin registros.</td></tr>}
                            </tbody>
                        </table>
                    </Table>
                    {records.data && records.data.pagination.total > records.data.items.length && <small className="attendanceDetail__limit">Mostrando {records.data.items.length} de {records.data.pagination.total}. Puedes descargar la lista en Excel.</small>}
                </div>
            </Modal>
        </div>
    );
}
