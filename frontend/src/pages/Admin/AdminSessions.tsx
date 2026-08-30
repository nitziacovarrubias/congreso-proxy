import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { HiCheck, HiDownload, HiEye, HiOutlineCamera, HiOutlineClock, HiOutlinePlus, HiStop } from "react-icons/hi";
import Modal from "../../components/Admin/Modal";
import Table from "../../components/Admin/Table";
import { api, ApiError } from "../../lib/apiClient";
import type { AttendanceSession } from "../../lib/types";
import "./AdminSessions.css";

const timeZone = "America/Hermosillo";

function format(value: string) {
    return new Intl.DateTimeFormat("es-MX", { dateStyle: "medium", timeStyle: "short", timeZone }).format(new Date(value));
}

function formatTime(value: string) {
    return new Intl.DateTimeFormat("es-MX", { hour: "2-digit", minute: "2-digit", timeZone }).format(new Date(value));
}

function dayKey(value: string) {
    const parts = new Intl.DateTimeFormat("en", { year: "numeric", month: "2-digit", day: "2-digit", timeZone }).formatToParts(new Date(value));
    const part = (type: Intl.DateTimeFormatPartTypes) => parts.find((item) => item.type === type)?.value ?? "";
    return `${part("year")}-${part("month")}-${part("day")}`;
}

function dayLabel(value: string) {
    const label = new Intl.DateTimeFormat("es-MX", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone }).format(new Date(value));
    return label.charAt(0).toUpperCase() + label.slice(1);
}

function duration(session: AttendanceSession) {
    const end = session.endedAt ? new Date(session.endedAt).getTime() : Date.now();
    const minutes = Math.max(0, Math.floor((end - new Date(session.startedAt).getTime()) / 60_000));
    return `${Math.floor(minutes / 60)} h ${minutes % 60} min`;
}

type RecordRow = {
    id: string;
    scannedAt: string;
    source: string;
    registration: { folio: string; firstName: string; lastName: string; secondLastName?: string | null; packageNameSnapshot: string };
    scannedByAdmin?: { email: string } | null;
};

export default function AdminSessions() {
    const queryClient = useQueryClient();
    const [newOpen, setNewOpen] = useState(false);
    const [name, setName] = useState("");
    const [description, setDescription] = useState("");
    const [selected, setSelected] = useState<AttendanceSession | null>(null);
    const [closeTarget, setCloseTarget] = useState<AttendanceSession | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const sessions = useQuery({ queryKey: ["attendance-sessions"], queryFn: api.attendance.list, refetchInterval: 15_000 });
    const records = useQuery({ queryKey: ["attendance-records", selected?.id], queryFn: () => api.attendance.records(selected!.id), enabled: Boolean(selected) });
    const openSession = useMemo(() => sessions.data?.find((item) => item.status === "OPEN") ?? null, [sessions.data]);
    const groupedSessions = useMemo(() => {
        const groups = new Map<string, { date: string; sessions: AttendanceSession[] }>();
        for (const session of sessions.data ?? []) {
            const key = dayKey(session.startedAt);
            const current = groups.get(key) ?? { date: session.startedAt, sessions: [] };
            current.sessions.push(session);
            groups.set(key, current);
        }
        return Array.from(groups.values())
            .map((group) => ({
                ...group,
                sessions: group.sessions.sort(
                    (first, second) => new Date(first.startedAt).getTime() - new Date(second.startedAt).getTime(),
                ),
            }))
            .sort((first, second) => new Date(second.date).getTime() - new Date(first.date).getTime());
    }, [sessions.data]);

    const refresh = async () => {
        await queryClient.invalidateQueries({ queryKey: ["attendance-sessions"] });
    };

    const create = async (event: React.FormEvent) => {
        event.preventDefault();
        setLoading(true);
        setError(null);
        try {
            await api.attendance.create({ name, description: description || undefined });
            setNewOpen(false);
            setName("");
            setDescription("");
            await refresh();
        } catch (reason) {
            setError(reason instanceof ApiError ? reason.message : "No fue posible iniciar la asistencia.");
        } finally {
            setLoading(false);
        }
    };

    const close = async () => {
        if (!closeTarget) return;
        setLoading(true);
        setError(null);
        try {
            await api.attendance.close(closeTarget.id);
            setCloseTarget(null);
            await refresh();
        } catch (reason) {
            setError(reason instanceof ApiError ? reason.message : "No fue posible finalizar la asistencia.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="adminPage">
            {error && <div className="adminAlert adminAlert--error">{error}</div>}
            {openSession ? <section className="activeSession"><div className="activeSession__left"><div className="activeSession__pulse"><HiOutlineCamera /></div><div><h3>{openSession.name}</h3><p>Inició {format(openSession.startedAt)} · {duration(openSession)} · {openSession._count?.records ?? 0} registros</p></div></div><div className="adminInlineActions"><Link className="adminButton adminButton--success" to="/admin/scanner"><HiOutlineCamera /> Escanear</Link><button className="adminButton adminButton--danger" onClick={() => setCloseTarget(openSession)}><HiStop /> Finalizar</button></div></section> : <section className="activeSession sessionInactive"><div className="activeSession__left"><div className="activeSession__pulse"><HiOutlineClock /></div><div><h3>No hay asistencia abierta</h3><p>Inicia una asistencia para habilitar el escáner.</p></div></div><button className="adminButton" onClick={() => setNewOpen(true)}><HiOutlinePlus /> Nueva asistencia</button></section>}

            <section className="adminPanel adminSessions__historyPanel">
                <header className="adminPanel__header"><div><h2>Historial de asistencias</h2><p>Cada tabla corresponde al día en que se abrieron las asistencias.</p></div>{!openSession && <button className="adminButton" onClick={() => setNewOpen(true)}><HiOutlinePlus /> Nueva</button>}</header>
                {sessions.isError && <div className="adminAlert adminAlert--error">No fue posible cargar las asistencias.</div>}
                <div className="sessionDayList">
                    {groupedSessions.map((group) => (
                        <section className="sessionDayTable" key={dayKey(group.date)}>
                            <Table>
                                <table className="table adminSessions__dayTable">
                                    <thead>
                                        <tr className="sessionDayTable__dateRow">
                                            <th colSpan={6}>
                                                <div className="sessionDayTable__date">
                                                    <span><HiOutlineClock /> {dayLabel(group.date)}</span>
                                                    <b>{group.sessions.length} {group.sessions.length === 1 ? "asistencia" : "asistencias"}</b>
                                                </div>
                                            </th>
                                        </tr>
                                        <tr>
                                            <th>Asistencia</th>
                                            <th>Horario</th>
                                            <th>Duración</th>
                                            <th>Registros</th>
                                            <th>Estado</th>
                                            <th className="sessionDayTable__actionsHeading">Acciones</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {group.sessions.map((session) => (
                                            <tr key={session.id}>
                                                <td>
                                                    <div className="sessionDayTable__name">
                                                        <b>{session.name}</b>
                                                        {session.description && <span>{session.description}</span>}
                                                    </div>
                                                </td>
                                                <td>
                                                    <span className="sessionDayTable__schedule">
                                                        {formatTime(session.startedAt)}
                                                        <small>{session.endedAt ? `a ${formatTime(session.endedAt)}` : "En curso"}</small>
                                                    </span>
                                                </td>
                                                <td>{duration(session)}</td>
                                                <td><b className="sessionDayTable__count">{session._count?.records ?? 0}</b></td>
                                                <td><span className={`sessionStatus sessionStatus--${session.status === "OPEN" ? "open" : "closed"}`}>{session.status === "OPEN" ? "Abierta" : "Finalizada"}</span></td>
                                                <td>
                                                    <div className="adminInlineActions sessionDayTable__actions">
                                                        <button className="adminButton adminButton--ghost adminButton--small" onClick={() => setSelected(session)}><HiEye /> Ver</button>
                                                        <a className="adminButton adminButton--ghost adminButton--small" href={api.attendance.exportUrl(session.id)}><HiDownload /> Excel</a>
                                                        {session.status === "OPEN" && <button className="adminButton adminButton--danger adminButton--small" onClick={() => setCloseTarget(session)}><HiStop /> Finalizar</button>}
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </Table>
                        </section>
                    ))}
                    {!sessions.isLoading && groupedSessions.length === 0 && <div className="emptyState"><HiOutlineClock /><h3>Aún no hay asistencias</h3><p>Inicia la primera toma de asistencia.</p></div>}
                </div>
            </section>

            <Modal open={newOpen} title="Nueva asistencia" description="La fecha y hora se registrarán automáticamente." onClose={() => setNewOpen(false)}>
                <form onSubmit={create}><label className="adminField"><span>Nombre *</span><input className="adminInput" value={name} onChange={(event) => setName(event.target.value)} placeholder="Ej. Entrada día 1" autoFocus required minLength={3} /></label><label className="adminField adminSessions__descriptionField"><span>Descripción</span><textarea className="adminTextarea" value={description} onChange={(event) => setDescription(event.target.value)} placeholder="Opcional" /></label><div className="adminFormActions"><button type="button" className="adminButton adminButton--ghost" onClick={() => setNewOpen(false)}>Cancelar</button><button className="adminButton" disabled={loading || name.trim().length < 3}><HiCheck /> Iniciar</button></div></form>
            </Modal>

            <Modal open={Boolean(closeTarget)} title="Finalizar asistencia" description="Después de finalizar no podrán agregarse más registros." onClose={() => setCloseTarget(null)}>
                <p className="adminSessions__confirmCopy">Se conservarán todos los registros de <b>{closeTarget?.name}</b>.</p><div className="adminFormActions"><button className="adminButton adminButton--ghost" onClick={() => setCloseTarget(null)}>Volver</button><button className="adminButton adminButton--danger" disabled={loading} onClick={() => void close()}><HiStop /> Finalizar definitivamente</button></div>
            </Modal>

            <Modal open={Boolean(selected)} title={selected?.name ?? "Asistencia"} description={selected ? `${format(selected.startedAt)} · ${selected._count?.records ?? 0} participantes` : undefined} onClose={() => setSelected(null)} wide>
                <div className="adminInlineActions adminSessions__recordsActions">{selected && <a className="adminButton adminButton--ghost" href={api.attendance.exportUrl(selected.id)}><HiDownload /> Exportar Excel</a>}</div>
                <Table><table className="table adminSessions__recordsTable"><thead><tr><th>Folio</th><th>Participante</th><th>Paquete</th><th>Fecha y hora</th><th>Registro</th></tr></thead><tbody>{(records.data?.items as unknown as RecordRow[] | undefined)?.map((record) => <tr key={record.id}><td><b>{record.registration.folio}</b></td><td>{[record.registration.firstName, record.registration.lastName, record.registration.secondLastName].filter(Boolean).join(" ")}</td><td>{record.registration.packageNameSnapshot}</td><td>{format(record.scannedAt)}</td><td>{record.source === "MANUAL" ? "Manual" : "Código QR"}</td></tr>)}{!records.isLoading && !records.data?.items.length && <tr><td colSpan={5}>Sin registros.</td></tr>}</tbody></table></Table>
            </Modal>
        </div>
    );
}