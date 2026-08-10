import { useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocation, useNavigate } from "react-router-dom";
import { HiBadgeCheck, HiCheck, HiDownload, HiEye, HiOutlineCash, HiOutlinePencil, HiOutlineSearch, HiOutlineTrash, HiRefresh, HiUserGroup, HiX } from "react-icons/hi";
import { BsWhatsapp } from "react-icons/bs";
import BadgeModal from "../../components/Admin/BadgeModal";
import Modal from "../../components/Admin/Modal";
import PinConfirmModal, { type PinRequest } from "../../components/Admin/PinConfirmModal";
import StatusBadge from "../../components/Admin/StatusBadge";
import Table from "../../components/Admin/Table";
import { api, ApiError } from "../../lib/apiClient";
import type { PaymentMethod, PaymentStatus, RegistrationDetail, RegistrationRow } from "../../lib/types";

function fullName(item: Pick<RegistrationRow, "firstName" | "lastName" | "secondLastName">) {
    return [item.firstName, item.lastName, item.secondLastName].filter(Boolean).join(" ");
}

function date(value: string) {
    return new Intl.DateTimeFormat("es-MX", { dateStyle: "medium", timeStyle: "short", timeZone: "America/Hermosillo" }).format(new Date(value));
}

export default function AdminParticipants() {
    const navigate = useNavigate();
    const location = useLocation() as { state?: { toast?: string } };
    const queryClient = useQueryClient();
    const [search, setSearch] = useState("");
    const [q, setQ] = useState("");
    const [status, setStatus] = useState("");
    const [packageId, setPackageId] = useState("");
    const [paymentStatus, setPaymentStatus] = useState("");
    const [page, setPage] = useState(1);
    const [selectedId, setSelectedId] = useState<string | null>(null);
    const [badgeRegistration, setBadgeRegistration] = useState<RegistrationRow | RegistrationDetail | null>(null);
    const [pinRequest, setPinRequest] = useState<PinRequest | null>(null);
    const [editOpen, setEditOpen] = useState(false);
    const [message, setMessage] = useState<string | null>(location.state?.toast ?? null);
    const [actionError, setActionError] = useState<string | null>(null);
    const [selection, setSelection] = useState<Set<string>>(new Set());
    const [edit, setEdit] = useState({ firstName: "", lastName: "", secondLastName: "", email: "", phone: "", packageId: "", notes: "" });
    const [payment, setPayment] = useState({ amount: "", method: "BANK_TRANSFER" as PaymentMethod, status: "CONFIRMED" as PaymentStatus, reference: "", notes: "" });

    const packages = useQuery({ queryKey: ["public-packages"], queryFn: api.public.packages });
    const registrations = useQuery({
        queryKey: ["registrations", q, status, packageId, paymentStatus, page],
        queryFn: () => api.registrations.list({ q, status, packageId, paymentStatus, page, pageSize: 20 }),
    });
    const detail = useQuery({
        queryKey: ["registration-detail", selectedId],
        queryFn: () => api.registrations.detail(selectedId!),
        enabled: Boolean(selectedId),
    });

    useEffect(() => {
        if (!detail.data) return;
        setEdit({
            firstName: detail.data.firstName, lastName: detail.data.lastName, secondLastName: detail.data.secondLastName ?? "",
            email: detail.data.email ?? "", phone: detail.data.phone, packageId: detail.data.package.id, notes: detail.data.notes ?? "",
        });
        setPayment((current) => ({ ...current, amount: String(detail.data.packagePriceSnapshot) }));
    }, [detail.data]);

    const refresh = async () => {
        await Promise.all([
            queryClient.invalidateQueries({ queryKey: ["registrations"] }),
            selectedId ? queryClient.invalidateQueries({ queryKey: ["registration-detail", selectedId] }) : Promise.resolve(),
            queryClient.invalidateQueries({ queryKey: ["dashboard-summary"] }),
        ]);
    };

    const run = async (action: () => Promise<unknown>, success: string) => {
        setActionError(null);
        try { await action(); setMessage(success); await refresh(); }
        catch (reason) { setActionError(reason instanceof ApiError ? reason.message : "No se pudo completar la acción."); throw reason; }
    };

    const askPin = (request: Omit<PinRequest, "onAuthorized"> & { onAuthorized: (token: string) => Promise<void> }) => setPinRequest(request);
    const rows = useMemo(() => registrations.data?.items ?? [], [registrations.data?.items]);
    const selectedConfirmed = useMemo(() => rows.filter((item) => selection.has(item.id) && item.status === "CONFIRMED"), [rows, selection]);

    const submitSearch = (event: React.FormEvent) => { event.preventDefault(); setPage(1); setQ(search.trim()); };
    const toggle = (id: string) => setSelection((current) => { const next = new Set(current); if (next.has(id)) next.delete(id); else next.add(id); return next; });

    const saveEdit = () => {
        if (!detail.data) return;
        askPin({
            action: "EDIT_REGISTRATION", resourceId: detail.data.id, title: "Guardar cambios protegidos",
            description: "Confirma el NIP para modificar los datos personales.",
            onAuthorized: async (token) => { await run(() => api.registrations.update(detail.data!.id, { ...edit, secondLastName: edit.secondLastName || null, email: edit.email || null, notes: edit.notes || null }, token), "Datos actualizados."); setEditOpen(false); },
        });
    };

    const savePayment = async () => {
        if (!detail.data) return;
        const hasConfirmed = detail.data.payments.some((item) => item.status === "CONFIRMED");
        const action = (token?: string) => run(() => api.registrations.payment(detail.data!.id, { amount: Number(payment.amount), currency: "MXN", method: payment.method, status: payment.status, reference: payment.reference || undefined, notes: payment.notes || undefined }, token), "Pago registrado.");
        if (hasConfirmed) askPin({ action: "PAYMENT_OVERRIDE", resourceId: detail.data.id, title: "Modificar pago confirmado", description: "Este registro ya tiene un pago confirmado. Ingresa el NIP para continuar.", onAuthorized: async (token) => { await action(token); } });
        else await action();
    };

    return (
        <div className="adminPage">
            {message && <div className="adminAlert adminAlert--success" style={{ display: "flex", justifyContent: "space-between" }}><span>{message}</span><button className="iconButton" onClick={() => setMessage(null)} aria-label="Cerrar mensaje"><HiX /></button></div>}
            <section className="adminPanel">
                <header className="adminPanel__header"><div><h2>Registros y participantes</h2><p>Busca, filtra y gestiona cada expediente.</p></div><div className="adminInlineActions"><a className="adminButton adminButton--ghost" href={api.registrations.exportUrl}><HiDownload /> CSV</a><button className="adminButton" onClick={() => navigate("/admin/participants/new")}>Nuevo</button></div></header>
                <form className="adminToolbar" onSubmit={submitSearch}>
                    <div className="adminSearch"><HiOutlineSearch /><input className="adminInput" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Nombre, folio, correo, teléfono o control…" /></div>
                    <select className="adminSelect" value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }}><option value="">Todos los estados</option><option value="PENDING_CONTACT">Por contactar</option><option value="PAYMENT_PENDING">Pago pendiente</option><option value="PAYMENT_REVIEW">En revisión</option><option value="CONFIRMED">Confirmados</option><option value="CANCELLED">Cancelados</option></select>
                    <select className="adminSelect" value={packageId} onChange={(event) => { setPackageId(event.target.value); setPage(1); }}><option value="">Todos los paquetes</option>{packages.data?.map((item) => <option value={item.id} key={item.id}>{item.name}</option>)}</select>
                    <select className="adminSelect" value={paymentStatus} onChange={(event) => { setPaymentStatus(event.target.value); setPage(1); }}><option value="">Cualquier pago</option><option value="PENDING">Pendiente</option><option value="REPORTED">Reportado</option><option value="CONFIRMED">Confirmado</option></select>
                    <button className="adminButton adminButton--ghost" aria-label="Buscar"><HiOutlineSearch /></button>
                </form>

                {selectedConfirmed.length > 0 && <div className="adminAlert" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}><span>{selectedConfirmed.length} carnet(es) seleccionado(s)</span><button className="adminButton adminButton--small" onClick={() => void api.badges.downloadBatch({ registrationIds: selectedConfirmed.map((item) => item.id) })}><HiDownload /> Descargar PDF</button></div>}
                {registrations.isError && <div className="adminAlert adminAlert--error">{registrations.error instanceof ApiError ? registrations.error.message : "No se pudo cargar la lista."}</div>}

                <div style={{ marginTop: 14 }}><Table><table className="table"><thead><tr><th><span className="srOnly">Seleccionar</span></th><th>Folio</th><th>Participante</th><th>Paquete</th><th>Estado</th><th>Pago</th><th>Asistencias</th><th style={{ textAlign: "right" }}>Acciones</th></tr></thead><tbody>
                    {rows.map((item) => <tr key={item.id}><td><input type="checkbox" checked={selection.has(item.id)} onChange={() => toggle(item.id)} aria-label={`Seleccionar ${fullName(item)}`} /></td><td><b>{item.folio}</b><small style={{ display: "block", color: "#8598a6" }}>{date(item.createdAt)}</small></td><td><b>{fullName(item)}</b><small style={{ display: "block", color: "#8598a6" }}>{item.email || item.phone}</small></td><td><span style={{ color: item.package.color, fontWeight: 900 }}>{item.packageNameSnapshot}</span></td><td><StatusBadge status={item.status} /></td><td>{item.payments[0] ? <StatusBadge status={item.payments[0].status} /> : <span>—</span>}</td><td>{item._count.attendanceRecords}</td><td><div className="rowActions"><button className="iconButton" onClick={() => setSelectedId(item.id)} title="Ver detalle" aria-label={`Ver detalle de ${fullName(item)}`}><HiEye /></button><button className="iconButton" disabled={!item.badge || item.badge.status !== "ACTIVE"} onClick={() => setBadgeRegistration(item)} title="Ver carnet" aria-label={`Ver carnet de ${fullName(item)}`}><HiBadgeCheck /></button></div></td></tr>)}
                    {!registrations.isLoading && rows.length === 0 && <tr><td colSpan={8}><div className="emptyState"><HiUserGroup /><h3>No hay coincidencias</h3><p>Cambia los filtros o registra un participante.</p></div></td></tr>}
                </tbody></table></Table></div>
                <div className="adminPagination"><span>{registrations.data?.pagination.total ?? 0} registros</span><div className="adminPagination__buttons"><button className="adminButton adminButton--ghost adminButton--small" disabled={page <= 1} onClick={() => setPage((value) => value - 1)}>Anterior</button><span style={{ padding: "9px" }}>Página {page} de {registrations.data?.pagination.totalPages || 1}</span><button className="adminButton adminButton--ghost adminButton--small" disabled={page >= (registrations.data?.pagination.totalPages || 1)} onClick={() => setPage((value) => value + 1)}>Siguiente</button></div></div>
            </section>

            <Modal open={Boolean(selectedId)} title="Expediente del participante" description={detail.data?.folio} onClose={() => setSelectedId(null)} wide>
                {detail.isLoading && <div className="emptyState">Cargando expediente…</div>}
                {detail.data && <>
                    <div className="detailHero"><div className="detailHero__avatar">{detail.data.firstName[0]}{detail.data.lastName[0]}</div><div><h3>{fullName(detail.data)}</h3><p>{detail.data.packageNameSnapshot} · {detail.data.folio}</p></div><div className="detailHero__status"><StatusBadge status={detail.data.status} /></div></div>
                    {actionError && <div className="adminAlert adminAlert--error">{actionError}</div>}
                    <div className="detailSections">
                        <section className="detailSection"><h4>Datos personales</h4><dl className="detailList"><div><dt>Correo</dt><dd>{detail.data.email || "—"}</dd></div><div><dt>Teléfono</dt><dd>{detail.data.phone}</dd></div><div><dt>Origen</dt><dd>{detail.data.source === "PUBLIC_FORM" ? "Formulario público" : "Administrador"}</dd></div><div><dt>Institución</dt><dd>{detail.data.isITHStudent ? "Instituto Tecnológico de Hermosillo" : detail.data.institutionName || "No aplica"}</dd></div>{detail.data.isITHStudent && <><div><dt>Control</dt><dd>{detail.data.controlNumber}</dd></div><div><dt>Carrera</dt><dd>{detail.data.career}</dd></div></>}</dl><button className="adminButton adminButton--ghost adminButton--small" style={{ marginTop: 12 }} onClick={() => setEditOpen(true)}><HiOutlinePencil /> Editar</button></section>
                        <section className="detailSection"><h4>Pago</h4>{detail.data.payments[0] ? <dl className="detailList"><div><dt>Estado</dt><dd><StatusBadge status={detail.data.payments[0].status} /></dd></div><div><dt>Importe</dt><dd>${Number(detail.data.payments[0].amount).toLocaleString("es-MX")}</dd></div><div><dt>Método</dt><dd>{detail.data.payments[0].method}</dd></div><div><dt>Referencia</dt><dd>{detail.data.payments[0].reference || "—"}</dd></div></dl> : <p className="adminPanel__header">Sin pagos registrados.</p>}<div className="adminFormGrid" style={{ marginTop: 12 }}><label className="adminField"><span>Importe</span><input className="adminInput" type="number" value={payment.amount} onChange={(event) => setPayment((current) => ({ ...current, amount: event.target.value }))} /></label><label className="adminField"><span>Método</span><select className="adminSelect" value={payment.method} onChange={(event) => setPayment((current) => ({ ...current, method: event.target.value as PaymentMethod }))}><option value="BANK_TRANSFER">Transferencia</option><option value="CASH">Efectivo</option><option value="OTHER">Otro</option></select></label><label className="adminField"><span>Estado</span><select className="adminSelect" value={payment.status} onChange={(event) => setPayment((current) => ({ ...current, status: event.target.value as PaymentStatus }))}><option value="CONFIRMED">Confirmado</option><option value="REPORTED">Reportado</option><option value="PENDING">Pendiente</option></select></label><label className="adminField"><span>Referencia</span><input className="adminInput" value={payment.reference} onChange={(event) => setPayment((current) => ({ ...current, reference: event.target.value }))} /></label></div><button className="adminButton adminButton--small" style={{ marginTop: 10 }} disabled={!payment.amount} onClick={() => void savePayment()}><HiOutlineCash /> Registrar pago</button></section>
                        <section className="detailSection"><h4>Carnet</h4><dl className="detailList"><div><dt>Estado</dt><dd>{detail.data.badge?.status ?? "Sin generar"}</dd></div><div><dt>Generado</dt><dd>{detail.data.badge ? date(detail.data.badge.generatedAt) : "—"}</dd></div></dl><div className="adminInlineActions" style={{ marginTop: 12 }}><button className="adminButton adminButton--ghost adminButton--small" disabled={!detail.data.badge} onClick={() => setBadgeRegistration(detail.data!)}><HiEye /> Ver</button><button className="adminButton adminButton--ghost adminButton--small" onClick={() => askPin({ action: "REGENERATE_BADGE", resourceId: detail.data!.id, title: "Regenerar carnet", description: "El QR anterior dejará de funcionar.", onAuthorized: async (token) => { await run(() => api.badges.regenerate(detail.data!.id, token), "Carnet regenerado."); } })}><HiRefresh /> Regenerar</button></div></section>
                        <section className="detailSection"><h4>Acciones</h4><div className="adminInlineActions"><button className="adminButton adminButton--success adminButton--small" disabled={detail.data.status === "CONFIRMED"} onClick={() => void run(() => api.registrations.confirm(detail.data!.id), "Participante confirmado.")}><HiCheck /> Confirmar</button><button className="adminButton adminButton--ghost adminButton--small" onClick={() => void run(() => api.registrations.retryWhatsApp(detail.data!.id), "Seguimiento de WhatsApp procesado.")}><BsWhatsapp /> WhatsApp</button><button className="adminButton adminButton--danger adminButton--small" onClick={() => askPin({ action: "CANCEL_REGISTRATION", resourceId: detail.data!.id, title: "Cancelar registro", description: "El carnet quedará revocado y el historial se conservará.", onAuthorized: async (token) => { await run(() => api.registrations.cancel(detail.data!.id, token), "Registro cancelado."); } })}>Cancelar</button><button className="adminButton adminButton--danger adminButton--small" onClick={() => askPin({ action: "DELETE_REGISTRATION", resourceId: detail.data!.id, title: "Eliminar registro", description: "Se aplicará borrado lógico; pagos y asistencias seguirán en el historial.", onAuthorized: async (token) => { await run(() => api.registrations.remove(detail.data!.id, token), "Registro eliminado."); setSelectedId(null); } })}><HiOutlineTrash /> Eliminar</button></div></section>
                        <section className="detailSection detailSection--wide"><h4>Historial de asistencias</h4><div className="timeline">{detail.data.attendanceRecords.map((record) => <div className="timeline__item" key={record.id}><b>{record.attendanceSession.name}</b><span>{date(record.scannedAt)} · {record.source === "MANUAL" ? "Manual" : "QR"}</span></div>)}{detail.data.attendanceRecords.length === 0 && <span style={{ fontSize: ".7rem", color: "#7a8e9e" }}>Sin asistencias registradas.</span>}</div></section>
                    </div>
                </>}
            </Modal>

            <Modal open={editOpen} title="Editar participante" description="Esta operación requiere NIP." onClose={() => setEditOpen(false)}>
                <div className="adminFormGrid"><label className="adminField"><span>Nombre</span><input className="adminInput" value={edit.firstName} onChange={(event) => setEdit((current) => ({ ...current, firstName: event.target.value }))} /></label><label className="adminField"><span>Primer apellido</span><input className="adminInput" value={edit.lastName} onChange={(event) => setEdit((current) => ({ ...current, lastName: event.target.value }))} /></label><label className="adminField"><span>Segundo apellido</span><input className="adminInput" value={edit.secondLastName} onChange={(event) => setEdit((current) => ({ ...current, secondLastName: event.target.value }))} /></label><label className="adminField"><span>Teléfono</span><input className="adminInput" value={edit.phone} onChange={(event) => setEdit((current) => ({ ...current, phone: event.target.value }))} /></label><label className="adminField"><span>Correo</span><input className="adminInput" value={edit.email} onChange={(event) => setEdit((current) => ({ ...current, email: event.target.value }))} /></label><label className="adminField"><span>Paquete</span><select className="adminSelect" value={edit.packageId} onChange={(event) => setEdit((current) => ({ ...current, packageId: event.target.value }))}>{packages.data?.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label><label className="adminField adminField--wide"><span>Notas</span><textarea className="adminTextarea" value={edit.notes} onChange={(event) => setEdit((current) => ({ ...current, notes: event.target.value }))} /></label></div><div className="adminFormActions"><button className="adminButton adminButton--ghost" onClick={() => setEditOpen(false)}>Cancelar</button><button className="adminButton" onClick={saveEdit}>Continuar con NIP</button></div>
            </Modal>

            <BadgeModal registration={badgeRegistration} onClose={() => setBadgeRegistration(null)} onRegenerate={badgeRegistration ? () => askPin({ action: "REGENERATE_BADGE", resourceId: badgeRegistration.id, title: "Regenerar carnet", description: "El QR anterior dejará de funcionar.", onAuthorized: async (token) => { await run(() => api.badges.regenerate(badgeRegistration.id, token), "Carnet regenerado."); setBadgeRegistration(null); } }) : undefined} />
            <PinConfirmModal request={pinRequest} onClose={() => setPinRequest(null)} />
        </div>
    );
}