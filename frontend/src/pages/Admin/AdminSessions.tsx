import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { HiCheck, HiDownload, HiEye, HiOutlineCamera, HiOutlineClock, HiOutlinePlus, HiStop } from "react-icons/hi";
import Modal from "../../components/Admin/Modal";
import Table from "../../components/Admin/Table";
import { api, ApiError } from "../../lib/apiClient";
import type { AttendanceSession } from "../../lib/types";

function format(value: string) {
    return new Intl.DateTimeFormat("es-MX", { dateStyle: "medium", timeStyle: "short", timeZone: "America/Hermosillo" }).format(new Date(value));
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

    const refresh = async () => {
        await Promise.all([
            queryClient.invalidateQueries({ queryKey: ["attendance-sessions"] }),
            queryClient.invalidateQueries({ queryKey: ["dashboard-summary"] }),
        ]);
    };

    const create = async (event: React.FormEvent) => {
        event.preventDefault(); setLoading(true); setError(null);
        try { await api.attendance.create({ name, description: description || undefined }); setNewOpen(false); setName(""); setDescription(""); await refresh(); }
        catch (reason) { setError(reason instanceof ApiError ? reason.message : "No se pudo iniciar la asistencia."); }
        finally { setLoading(false); }
    };

    const close = async () => {
        if (!closeTarget) return; setLoading(true); setError(null);
        try { await api.attendance.close(closeTarget.id); setCloseTarget(null); await refresh(); }
        catch (reason) { setError(reason instanceof ApiError ? reason.message : "No se pudo finalizar."); }
        finally { setLoading(false); }
    };

    return (
        <div className="adminPage">
            {error && <div className="adminAlert adminAlert--error">{error}</div>}
            {openSession ? <section className="activeSession"><div className="activeSession__left"><div className="activeSession__pulse"><HiOutlineCamera /></div><div><h3>{openSession.name}</h3><p>Inició {format(openSession.startedAt)} · {duration(openSession)} · {openSession._count?.records ?? 0} registros</p></div></div><div className="adminInlineActions"><Link className="adminButton adminButton--success" to="/admin/scanner"><HiOutlineCamera /> Escanear</Link><button className="adminButton adminButton--danger" onClick={() => setCloseTarget(openSession)}><HiStop /> Finalizar</button></div></section> : <section className="activeSession" style={{ borderColor: "#dce6ee", background: "#fff" }}><div className="activeSession__left"><div className="activeSession__pulse" style={{ background: "#edf3f7", color: "#648198" }}><HiOutlineClock /></div><div><h3>No hay asistencia abierta</h3><p>Inicia una sesión para habilitar el escáner.</p></div></div><button className="adminButton" onClick={() => setNewOpen(true)}><HiOutlinePlus /> Nueva asistencia</button></section>}

            <section className="adminPanel" style={{ marginTop: 16 }}>
                <header className="adminPanel__header"><div><h2>Historial de asistencias</h2><p>Consulta, filtra y exporta cada sesión.</p></div>{!openSession && <button className="adminButton" onClick={() => setNewOpen(true)}><HiOutlinePlus /> Nueva</button>}</header>
                {sessions.isError && <div className="adminAlert adminAlert--error">No se pudieron cargar las asistencias.</div>}
                <div className="sessionGrid">
                    {sessions.data?.map((session) => <article className="sessionCard" key={session.id}><div className="sessionCard__top"><span className={`statusBadge statusBadge--${session.status === "OPEN" ? "review" : "confirmed"}`}>{session.status === "OPEN" ? "Abierta" : "Finalizada"}</span><b>{session._count?.records ?? 0}</b></div><h3>{session.name}</h3><p>{format(session.startedAt)} · {duration(session)}</p><div className="adminInlineActions" style={{ marginTop: 12 }}><button className="adminButton adminButton--ghost adminButton--small" onClick={() => setSelected(session)}><HiEye /> Ver</button><a className="adminButton adminButton--ghost adminButton--small" href={api.attendance.exportUrl(session.id)}><HiDownload /> CSV</a>{session.status === "OPEN" && <button className="adminButton adminButton--danger adminButton--small" onClick={() => setCloseTarget(session)}><HiStop /> Finalizar</button>}</div></article>)}
                    {!sessions.isLoading && sessions.data?.length === 0 && <div className="emptyState"><HiOutlineClock /><h3>Aún no hay sesiones</h3><p>Inicia la primera toma de asistencia.</p></div>}
                </div>
            </section>

            <Modal open={newOpen} title="Nueva asistencia" description="La fecha y hora se asignarán en el servidor." onClose={() => setNewOpen(false)}>
                <form onSubmit={create}><label className="adminField"><span>Nombre *</span><input className="adminInput" value={name} onChange={(event) => setName(event.target.value)} placeholder="Ej. Entrada día 1" autoFocus required minLength={3} /></label><label className="adminField" style={{ marginTop: 12 }}><span>Descripción</span><textarea className="adminTextarea" value={description} onChange={(event) => setDescription(event.target.value)} placeholder="Opcional" /></label><div className="adminAlert">Hora actual informativa: {new Date().toLocaleString("es-MX", { timeZone: "America/Hermosillo" })}</div><div className="adminFormActions"><button type="button" className="adminButton adminButton--ghost" onClick={() => setNewOpen(false)}>Cancelar</button><button className="adminButton" disabled={loading || name.trim().length < 3}><HiCheck /> Iniciar</button></div></form>
            </Modal>

            <Modal open={Boolean(closeTarget)} title="Finalizar asistencia" description="Después de finalizar no podrán agregarse más registros." onClose={() => setCloseTarget(null)}>
                <p style={{ fontSize: ".8rem", color: "#5f788b" }}>Se conservarán todos los registros de <b>{closeTarget?.name}</b>.</p><div className="adminFormActions"><button className="adminButton adminButton--ghost" onClick={() => setCloseTarget(null)}>Volver</button><button className="adminButton adminButton--danger" disabled={loading} onClick={() => void close()}><HiStop /> Finalizar definitivamente</button></div>
            </Modal>

            <Modal open={Boolean(selected)} title={selected?.name ?? "Asistencia"} description={selected ? `${format(selected.startedAt)} · ${selected._count?.records ?? 0} participantes` : undefined} onClose={() => setSelected(null)} wide>
                <div className="adminInlineActions" style={{ justifyContent: "flex-end", marginBottom: 12 }}>{selected && <a className="adminButton adminButton--ghost" href={api.attendance.exportUrl(selected.id)}><HiDownload /> Exportar CSV</a>}</div>
                <Table><table className="table" style={{ minWidth: 700 }}><thead><tr><th>Folio</th><th>Participante</th><th>Paquete</th><th>Hora</th><th>Origen</th></tr></thead><tbody>{(records.data?.items as unknown as RecordRow[] | undefined)?.map((record) => <tr key={record.id}><td><b>{record.registration.folio}</b></td><td>{[record.registration.firstName, record.registration.lastName, record.registration.secondLastName].filter(Boolean).join(" ")}</td><td>{record.registration.packageNameSnapshot}</td><td>{format(record.scannedAt)}</td><td>{record.source === "MANUAL" ? "Manual" : "QR"}</td></tr>)}{!records.isLoading && !records.data?.items.length && <tr><td colSpan={5}>Sin registros.</td></tr>}</tbody></table></Table>
            </Modal>
        </div>
    );
}