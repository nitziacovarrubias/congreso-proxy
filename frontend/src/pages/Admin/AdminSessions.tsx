import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import {
    FiAlertCircle, FiCalendar, FiCamera, FiClock, FiDownload,
    FiEdit3, FiEye, FiLoader, FiMapPin, FiPlay, FiPlus,
    FiSearch, FiTool, FiTrash2, FiUser, FiX,
} from "react-icons/fi";
import Modal from "../../components/Admin/Modal";
import Table from "../../components/Admin/Table";
import PasswordConfirmModal, { type PasswordRequest } from "../../components/Admin/PasswordConfirmModal";
import { useAuth } from "../../context/AuthContext";
import { api, ApiError } from "../../lib/apiClient";
import { fromAttendanceDateInput, toAttendanceDateInput } from "../../lib/attendanceDate";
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
const emptyForm = { name: "", description: "", type: "EVENT" as AttendanceType, activityId: "", responsibleName: "", startedAt: "" };

export default function AdminSessions() {
    const client = useQueryClient();
    const { user } = useAuth();
    const busy = useRef(false);
    const sessions = useQuery({ queryKey: ["attendance-sessions"], queryFn: api.attendance.list, refetchInterval: 15_000 });
    const activities = useQuery({ queryKey: ["activities", "attendance"], queryFn: () => api.activities.list() });
    const [mobileType, setMobileType] = useState<AttendanceType>("EVENT");
    const [newOpen, setNewOpen] = useState(false);
    const [editTarget, setEditTarget] = useState<AttendanceSession | null>(null);
    const [passwordRequest, setPasswordRequest] = useState<PasswordRequest | null>(null);
    const [form, setForm] = useState(emptyForm);
    const [selected, setSelected] = useState<AttendanceSession | null>(null);
    const [closeTarget, setCloseTarget] = useState<AttendanceSession | null>(null);
    const [search, setSearch] = useState("");
    const [{ q, page }, setRecordFilters] = useState({ q: "", page: 1 });
    const [loading, setLoading] = useState(false);
    const [createError, setCreateError] = useState<string | null>(null);
    const [closeError, setCloseError] = useState<string | null>(null);
    const selectedSession = sessions.data?.find((item) => item.id === selected?.id) ?? selected;
    const currentEditSession = sessions.data?.find((item) => item.id === editTarget?.id) ?? editTarget;
    // Missing counts must not allow a potentially destructive type/activity change.
    const activityLocked = Boolean(editTarget && currentEditSession?._count?.records !== 0);
    const formType = activityLocked ? currentEditSession!.type : form.type;
    const activityOptions = activities.data?.filter((item) => item.type === formType &&
        (item.isActive || item.id === currentEditSession?.activityId)) ?? [];
    const searchPending = search.trim() !== q;
    const records = useQuery({
        queryKey: ["attendance-records", selected?.id, q, page],
        queryFn: () => api.attendance.records(selected!.id, q, page), enabled: Boolean(selected) && !searchPending,
        meta: { backgroundSearch: true },
        refetchInterval: 15_000,
    });
    const recordRows = records.data?.items;
    useEffect(() => {
        const timer = window.setTimeout(() => setRecordFilters((current) =>
            current.q === search.trim() ? current : { q: search.trim(), page: 1 }), 300);
        return () => window.clearTimeout(timer);
    }, [search]);
    useEffect(() => {
        const totalPages = records.data?.pagination.totalPages;
        if (totalPages !== undefined && page > Math.max(1, totalPages)) {
            setRecordFilters((current) => ({ ...current, page: Math.max(1, totalPages) }));
        }
    }, [records.data?.pagination.totalPages, page]);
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
            // Omit an unchanged date so editing metadata preserves the original
            // seconds and milliseconds, including if another staff member scanned.
            const { startedAt: dateInput, ...fields } = form;
            const startedAt = editTarget && (activityLocked || dateInput === toAttendanceDateInput(editTarget.startedAt))
                ? undefined : fromAttendanceDateInput(dateInput);
            const input = { ...fields, ...(startedAt === undefined ? {} : { startedAt }), description: form.description || null,
                type: activityLocked ? currentEditSession!.type : form.type,
                activityId: activityLocked ? currentEditSession!.activityId ?? null : form.type === "EVENT" ? null : form.activityId || null };
            if (editTarget) await api.attendance.update(editTarget.id, input);
            else await api.attendance.create(input);
            setNewOpen(false);
            setEditTarget(null);
            setForm(emptyForm);
            await client.invalidateQueries({ queryKey: ["attendance-sessions"] });
        } catch (reason) {
            setCreateError(errorMessage(reason, editTarget ? "No se pudo guardar la asistencia." : "No se pudo iniciar la asistencia."));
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
    const cancelCreate = () => { if (!busy.current) { setNewOpen(false); setEditTarget(null); } };
    const cancelClose = () => { if (!busy.current) setCloseTarget(null); };
    const openCreate = (type: AttendanceType) => {
        setEditTarget(null);
        setForm({ ...emptyForm, type, startedAt: toAttendanceDateInput() });
        setCreateError(null);
        setNewOpen(true);
    };
    const openEdit = (session: AttendanceSession) => {
        setEditTarget(session);
        setForm({ name: session.name, description: session.description ?? "", type: session.type,
            activityId: session.activityId ?? "", responsibleName: session.responsibleName, startedAt: toAttendanceDateInput(session.startedAt) });
        setCreateError(null);
        setNewOpen(true);
    };
    const confirmDelete = (session: AttendanceSession) => {
        if (user?.role !== "SUPER_ADMIN") return;
        setPasswordRequest({
            action: "DELETE_ATTENDANCE_SESSION", resourceId: session.id,
            title: "Eliminar asistencia",
            description: `¿Eliminar la asistencia «${session.name}»? Dejará de aparecer en las listas, el escáner y el historial del participante. Los registros se conservarán en la base de datos y en la auditoría. Confirma con tu contraseña.`,
            onAuthorized: async (authorization) => {
                await api.attendance.remove(session.id, authorization);
                client.setQueryData<AttendanceSession[]>(["attendance-sessions"], (current) => current?.filter((item) => item.id !== session.id));
                if (selected?.id === session.id) setSelected(null);
                client.removeQueries({ queryKey: ["attendance-records", session.id] });
                client.removeQueries({ queryKey: ["attendance-participants", session.id] });
                await Promise.all([
                    client.invalidateQueries({ queryKey: ["attendance-sessions"] }),
                    client.invalidateQueries({ queryKey: ["registrations"] }),
                    client.invalidateQueries({ queryKey: ["registration-detail"] }),
                ]);
            },
        });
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
                                    {[...(byTypeAndDay[type] ?? [])]
                                        .sort(
                                            (a, b) =>
                                                new Date(a.date).getTime() -
                                                new Date(b.date).getTime()
                                        )
                                        .map((group) => (
                                            <section className="attendanceDay" key={dayKey(group.date)}>
                                                <h3>
                                                    <FiCalendar aria-hidden="true" />
                                                    {dayLabel(group.date)}
                                                </h3>

                                                <div className="attendanceDay__sessions">
                                                    {[...group.items]
                                                        .sort(
                                                            (a, b) =>
                                                                new Date(a.startedAt).getTime() -
                                                                new Date(b.startedAt).getTime()
                                                        )
                                                        .map((session) => (
                                                            <article
                                                                className={`attendanceSession ${
                                                                    session.status === "OPEN" ? "is-open" : "is-closed"
                                                                }`}
                                                                key={session.id}
                                                                aria-label={session.name}
                                                            >
                                                                <div className="attendanceSession__main">
                                                                    <div className="attendanceSession__info">
                                                                        <span className="attendanceSession__status">
                                                                            {session.status === "OPEN"
                                                                                ? <FiPlay aria-hidden="true" />
                                                                                : <FiX aria-hidden="true" />}
                                                                            {session.status === "OPEN" ? "Abierta" : "Cerrada"}
                                                                        </span>

                                                                        <h4>{session.name}</h4>

                                                                        {session.activity?.name &&
                                                                            session.activity.name !== session.name && (
                                                                                <p className="attendanceSession__activity">
                                                                                    {session.activity.name}
                                                                                </p>
                                                                            )}
                                                                    </div>

                                                                    <div
                                                                        className="attendanceSession__total"
                                                                        aria-label={`Total de asistencias: ${
                                                                            session._count?.records ?? 0
                                                                        }`}
                                                                    >
                                                                        <span>TOTAL</span>
                                                                        <strong>{session._count?.records ?? 0}</strong>
                                                                    </div>
                                                                </div>

                                                                <div className="attendanceSession__meta">
                                                                    <span title={format(session.startedAt)}>
                                                                        <FiClock aria-hidden="true" />
                                                                        {time(session.startedAt)}
                                                                    </span>
                                                                    <span title={session.responsibleName}>
                                                                        <FiUser aria-hidden="true" />
                                                                        {session.responsibleName}
                                                                    </span>
                                                                </div>

                                                                <div className="attendanceSession__actions">
                                                                    <button
                                                                        type="button"
                                                                        className="attendanceSessionAction--primary"
                                                                        onClick={() => {
                                                                            setSelected(session);
                                                                            setSearch("");
                                                                            setRecordFilters({ q: "", page: 1 });
                                                                        }}
                                                                    >
                                                                        <FiEye aria-hidden="true" />
                                                                        <span>Ver</span>
                                                                    </button>

                                                                    <button
                                                                        type="button"
                                                                        className="attendanceSessionAction--primary"
                                                                        onClick={() => openEdit(session)}
                                                                    >
                                                                        <FiEdit3 aria-hidden="true" />
                                                                        <span>Editar</span>
                                                                    </button>

                                                                    <a
                                                                        className="attendanceSessionAction--export"
                                                                        href={api.attendance.exportUrl(session.id)}
                                                                    >
                                                                        <FiDownload aria-hidden="true" />
                                                                        <span>Excel</span>
                                                                    </a>

                                                                    {session.status === "OPEN" && (
                                                                        <button
                                                                            type="button"
                                                                            className="attendanceSessionAction--close"
                                                                            onClick={() => {
                                                                                setCloseError(null);
                                                                                setCloseTarget(session);
                                                                            }}
                                                                        >
                                                                            <FiX aria-hidden="true" />
                                                                            <span>Cerrar</span>
                                                                        </button>
                                                                    )}

                                                                    {user?.role === "SUPER_ADMIN" && (
                                                                        <button
                                                                            type="button"
                                                                            className="attendanceSessionAction--delete"
                                                                            onClick={() => confirmDelete(session)}
                                                                        >
                                                                            <FiTrash2 aria-hidden="true" />
                                                                            <span>Eliminar</span>
                                                                        </button>
                                                                    )}
                                                                </div>
                                                            </article>
                                                        ))}
                                                </div>
                                            </section>
                                        ))}

                                    {sessions.isLoading && (
                                        <div className="attendanceEmpty" role="status">
                                            <FiLoader className="attendanceSpinner" aria-hidden="true" />
                                            Cargando…
                                        </div>
                                    )}

                                    {!sessions.isLoading &&
                                        !sessions.isError &&
                                        !byTypeAndDay[type]?.length && (
                                            <div className="attendanceEmpty">
                                                <Icon aria-hidden="true" />
                                                <span>Sin asistencias.</span>
                                            </div>
                                        )}
                                </div>
                        </section>
                    );
                })}
            </div>
            <Modal open={newOpen} title={editTarget ? "Editar asistencia" : "Nueva asistencia"} onClose={cancelCreate} wide>
                <form className="attendanceCreateForm" onSubmit={create}>
                    {createError && <div className="adminSessions__error attendanceCreateForm__error" role="alert"><FiAlertCircle aria-hidden="true" /><span>{createError}</span></div>}
                    <label className="adminField"><span>Tipo *</span>
                        <select className="adminSelect" value={formType} disabled={loading || activityLocked} onChange={(event) => setForm({ ...form, type: event.target.value as AttendanceType, activityId: "" })}>
                            <option value="EVENT">Evento general</option><option value="WORKSHOP">Taller</option><option value="VISIT">Visita</option>
                        </select>
                    </label>
                    {formType !== "EVENT" && <label className="adminField"><span>{formType === "WORKSHOP" ? "Taller" : "Visita"} *</span>
                        <select className="adminSelect" required value={activityLocked ? currentEditSession?.activityId ?? "" : form.activityId} disabled={loading || activityLocked || activities.isLoading || activities.isError} onChange={(event) => setForm({ ...form, activityId: event.target.value })}>
                            <option value="">{activities.isLoading ? "Cargando…" : "Seleccionar"}</option>
                            {currentEditSession?.type === formType && currentEditSession.activity && !activityOptions.some((item) => item.id === currentEditSession.activityId) &&
                                <option value={currentEditSession.activity.id}>{currentEditSession.activity.name}</option>}
                            {activityOptions.map((item) => <option key={item.id} value={item.id}>{item.name}{!item.isActive ? " (inactiva)" : ""}</option>)}
                        </select>
                    </label>}
                    {activityLocked && <p className="attendanceCreateForm__hint" role="note">La fecha, hora, tipo y actividad no se pueden cambiar porque la asistencia ya tiene registros.</p>}
                    {form.type !== "EVENT" && !activityLocked && activities.isError && <div className="adminSessions__error attendanceCreateForm__error" role="alert">
                        <FiAlertCircle aria-hidden="true" /><span>No se pudieron cargar las actividades.</span>
                        <button type="button" disabled={activities.isFetching || loading} onClick={() => void activities.refetch()}>Reintentar</button>
                    </div>}
                    <label className="adminField"><span>Nombre *</span><input className="adminInput" value={form.name} disabled={loading}
                        onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="Ej. Entrada día 1" required minLength={3} maxLength={120} /></label>
                    <label className="adminField"><span>Responsable *</span><input className="adminInput" value={form.responsibleName} disabled={loading}
                        onChange={(event) => setForm({ ...form, responsibleName: event.target.value })} required minLength={2} maxLength={120} /></label>
                    <label className="adminField adminField--wide"><span>Fecha y hora *</span>
                        <input className="adminInput" type="datetime-local" required step={60}
                            value={activityLocked ? toAttendanceDateInput(currentEditSession!.startedAt) : form.startedAt}
                            disabled={loading || activityLocked} aria-describedby="attendance-date-help"
                            onChange={(event) => setForm({ ...form, startedAt: event.target.value })} />
                        <small id="attendance-date-help" className="attendanceCreateForm__dateHelp">Horario de Hermosillo, Sonora.</small>
                    </label>
                    <label className="adminField adminField--wide"><span>Descripción</span><textarea className="adminTextarea" value={form.description} disabled={loading}
                        onChange={(event) => setForm({ ...form, description: event.target.value })} maxLength={500} /></label>
                    <div className="attendanceDialogActions">
                        <button type="button" className="attendanceButton attendanceButton--ghost" disabled={loading} onClick={cancelCreate}>Cancelar</button>
                        <button type="submit" className="attendanceButton attendanceButton--start" disabled={loading || (!activityLocked && form.type !== "EVENT" && (activities.isLoading || activities.isError))}>
                            {loading ? <FiLoader className="attendanceSpinner" aria-hidden="true" /> : editTarget ? <FiEdit3 aria-hidden="true" /> : <FiPlay aria-hidden="true" />}{loading ? (editTarget ? "Guardando…" : "Iniciando…") : editTarget ? "Guardar cambios" : "Iniciar"}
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
                    <form className="attendanceDetail__toolbar" onSubmit={(event) => { event.preventDefault(); setRecordFilters({ q: search.trim(), page: 1 }); }}>
                        <div className="attendanceDetail__search"><FiSearch aria-hidden="true" />
                            <input className="adminInput" aria-label="Buscar por nombre, folio o paquete" placeholder="Nombre, folio o paquete" value={search} maxLength={120} onChange={(event) => setSearch(event.target.value)} />
                        </div>
                        {selected && <a className="attendanceButton attendanceButton--export" href={api.attendance.exportUrl(selected.id)}><FiDownload aria-hidden="true" />Excel</a>}
                    </form>
                    {(records.isFetching || searchPending) && <p className="attendanceDetail__limit" role="status">Buscando registros…</p>}
                    {records.isError && <div className="adminSessions__error" role="alert">
                        <FiAlertCircle aria-hidden="true" /><span>{errorMessage(records.error, "No se pudieron cargar los registros.")}</span>
                        <button type="button" disabled={records.isFetching} onClick={() => void records.refetch()}>Reintentar</button>
                    </div>}
                    <Table>
                        <table className="table attendanceRecordsTable" aria-label="Participantes registrados" aria-busy={records.isFetching || searchPending}>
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
                    <nav className="adminPagination attendanceDetail__pagination" aria-label="Páginas de registros de asistencia">
                        <span>{records.data?.pagination.total ?? 0} registros</span>
                        <div className="adminPagination__buttons">
                            <button type="button" className="adminButton adminButton--ghost adminButton--small"
                                disabled={page <= 1 || records.isFetching || searchPending}
                                onClick={() => setRecordFilters((current) => ({ ...current, page: current.page - 1 }))}>Anterior</button>
                            <span aria-live="polite">Página {page} de {records.data?.pagination.totalPages || 1}</span>
                            <button type="button" className="adminButton adminButton--ghost adminButton--small"
                                disabled={!records.data || page >= (records.data.pagination.totalPages || 1) || records.isFetching || searchPending}
                                onClick={() => setRecordFilters((current) => ({ ...current, page: current.page + 1 }))}>Siguiente</button>
                        </div>
                    </nav>
                </div>
            </Modal>
            <PasswordConfirmModal request={passwordRequest} onClose={() => setPasswordRequest(null)} />
        </div>
    );
}
