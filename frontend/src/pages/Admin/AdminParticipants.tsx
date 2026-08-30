import { useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocation, useNavigate } from "react-router-dom";
import {
    HiBadgeCheck,
    HiDownload,
    HiEye,
    HiFlag,
    HiOutlineCash,
    HiOutlinePencil,
    HiOutlineSearch,
    HiOutlineTrash,
    HiRefresh,
    HiUserGroup,
    HiX,
} from "react-icons/hi";
import { BsWhatsapp } from "react-icons/bs";
import BadgeModal from "../../components/Admin/BadgeModal";
import Modal from "../../components/Admin/Modal";
import PinConfirmModal, { type PinRequest } from "../../components/Admin/PinConfirmModal";
import StatusBadge from "../../components/Admin/StatusBadge";
import Table from "../../components/Admin/Table";
import { api, ApiError } from "../../lib/apiClient";
import type { BadgeStyle, RegistrationDetail, RegistrationRow } from "../../lib/types";
import "./AdminParticipants.css";

const badgeStyleOptions: Array<{ value: BadgeStyle; label: string; color: string }> = [
    { value: "PINK", label: "Rosa", color: "#f05fd0" },
    { value: "PURPLE", label: "Morado", color: "#7b1ae7" },
    { value: "BLUE", label: "Azul", color: "#0947d3" },
    { value: "GREEN", label: "Verde", color: "#5cc18d" },
];

function fullName(item: Pick<RegistrationRow, "firstName" | "lastName" | "secondLastName">) {
    return [item.firstName, item.lastName, item.secondLastName].filter(Boolean).join(" ");
}

function formatDate(value: string) {
    return new Intl.DateTimeFormat("es-MX", {
        dateStyle: "medium",
        timeStyle: "short",
        timeZone: "America/Hermosillo",
    }).format(new Date(value));
}

function confirmedPayment(item: Pick<RegistrationRow, "payments">) {
    return item.payments.find((payment) => payment.status === "CONFIRMED") ?? null;
}

function whatsappLink(item: Pick<RegistrationRow, "phone" | "firstName" | "lastName" | "secondLastName" | "folio">) {
    const number = item.phone.replace(/\D/g, "");
    const message = `Hola, ${fullName(item)}. Te contactamos del Congreso PROXY para dar seguimiento a tu registro con folio ${item.folio}.`;
    return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}

export default function AdminParticipants() {
    const navigate = useNavigate();
    const location = useLocation() as { state?: { toast?: string } };
    const queryClient = useQueryClient();
    const [search, setSearch] = useState("");
    const [q, setQ] = useState("");
    const [packageId, setPackageId] = useState("");
    const [paidFilter, setPaidFilter] = useState("");
    const [page, setPage] = useState(1);
    const [selectedId, setSelectedId] = useState<string | null>(null);
    const [badgeRegistration, setBadgeRegistration] = useState<RegistrationRow | RegistrationDetail | null>(null);
    const [pinRequest, setPinRequest] = useState<PinRequest | null>(null);
    const [editOpen, setEditOpen] = useState(false);
    const [message, setMessage] = useState<string | null>(location.state?.toast ?? null);
    const [actionError, setActionError] = useState<string | null>(null);
    const [selection, setSelection] = useState<Set<string>>(new Set());
    const [edit, setEdit] = useState({ firstName: "", lastName: "", secondLastName: "", email: "", phone: "", packageId: "", notes: "" });
    const [paymentAmount, setPaymentAmount] = useState("");
    const [badgeStyle, setBadgeStyle] = useState<BadgeStyle>("BLUE");

    const packages = useQuery({ queryKey: ["public-packages"], queryFn: api.public.packages });
    const packageSummary = useQuery({ queryKey: ["package-registration-summary"], queryFn: api.registrations.packageSummary });
    const registrations = useQuery({
        queryKey: ["registrations", q, packageId, paidFilter, page],
        queryFn: () => api.registrations.list({ q, packageId, paid: paidFilter, page, pageSize: 20 }),
    });
    const detail = useQuery({
        queryKey: ["registration-detail", selectedId],
        queryFn: () => api.registrations.detail(selectedId!),
        enabled: Boolean(selectedId),
    });

    useEffect(() => {
        if (!detail.data) return;
        const payment = confirmedPayment(detail.data);
        setEdit({
            firstName: detail.data.firstName,
            lastName: detail.data.lastName,
            secondLastName: detail.data.secondLastName ?? "",
            email: detail.data.email ?? "",
            phone: detail.data.phone,
            packageId: detail.data.package.id,
            notes: detail.data.notes ?? "",
        });
        setPaymentAmount(String(payment?.amount ?? detail.data.packagePriceSnapshot));
        setBadgeStyle(detail.data.badge?.style ?? "BLUE");
    }, [detail.data]);

    const refresh = async () => {
        await Promise.all([
            queryClient.invalidateQueries({ queryKey: ["registrations"] }),
            queryClient.invalidateQueries({ queryKey: ["package-registration-summary"] }),
            selectedId ? queryClient.invalidateQueries({ queryKey: ["registration-detail", selectedId] }) : Promise.resolve(),
        ]);
    };

    const run = async (action: () => Promise<unknown>, success: string) => {
        setActionError(null);
        try {
            await action();
            setMessage(success);
            await refresh();
        } catch (reason) {
            setActionError(reason instanceof ApiError ? reason.message : "No fue posible completar la acción.");
            throw reason;
        }
    };

    const askPin = (request: PinRequest) => setPinRequest(request);
    const rows = useMemo(() => registrations.data?.items ?? [], [registrations.data?.items]);
    const selectedPaid = useMemo(
        () => rows.filter((item) => selection.has(item.id) && Boolean(confirmedPayment(item)) && item.badge?.status === "ACTIVE"),
        [rows, selection],
    );

    const submitSearch = (event: React.FormEvent) => {
        event.preventDefault();
        setPage(1);
        setQ(search.trim());
    };

    const toggle = (id: string) => setSelection((current) => {
        const next = new Set(current);
        if (next.has(id)) next.delete(id);
        else next.add(id);
        return next;
    });

    const saveEdit = () => {
        if (!detail.data) return;
        askPin({
            action: "EDIT_REGISTRATION",
            resourceId: detail.data.id,
            title: "Guardar cambios",
            description: "Ingresa el NIP administrativo para actualizar el registro.",
            onAuthorized: async (token) => {
                await run(
                    () => api.registrations.update(detail.data!.id, {
                        ...edit,
                        secondLastName: edit.secondLastName || null,
                        email: edit.email || null,
                        notes: edit.notes || null,
                    }, token),
                    "Datos actualizados correctamente.",
                );
                setEditOpen(false);
            },
        });
    };

    const savePayment = () => {
        if (!detail.data) return;
        const amount = Number(paymentAmount);
        if (!Number.isFinite(amount) || amount <= 0) {
            setActionError("Escribe una cantidad válida mayor a cero.");
            return;
        }
        askPin({
            action: "PAYMENT_OVERRIDE",
            resourceId: detail.data.id,
            title: confirmedPayment(detail.data) ? "Actualizar pago" : "Confirmar pago",
            description: "El registro quedará como PAGADO y su carnet se generará automáticamente.",
            onAuthorized: async (token) => {
                await run(
                    () => api.registrations.markPaid(detail.data!.id, amount, badgeStyle, token),
                    confirmedPayment(detail.data!) ? "Pago actualizado correctamente." : "Pago confirmado y carnet generado.",
                );
            },
        });
    };

    const currentPayment = detail.data ? confirmedPayment(detail.data) : null;
    const detailIsPaid = Boolean(currentPayment);

    return (
        <div className="adminPage">
            {message && <div className="adminAlert adminAlert--success adminParticipants__successAlert"><span>{message}</span><button className="iconButton" onClick={() => setMessage(null)} aria-label="Cerrar mensaje"><HiX /></button></div>}

            <section className="packageCounters" aria-label="Contadores por paquete">
                {packageSummary.data?.map((item) => (
                    <article className="packageCounter" key={item.packageId} style={{ "--package-color": item.color } as React.CSSProperties}>
                        <div className="packageCounter__flag"><HiFlag /></div>
                        <div className="packageCounter__heading"><span>{item.name}</span><strong>{item.registered}</strong></div>
                        <div className="packageCounter__metrics"><span><b>{item.registered}</b> registros</span><span><b>{item.paid}</b> pagados</span></div>
                    </article>
                ))}
            </section>

            <section className="adminPanel">
                <header className="adminPanel__header">
                    <div><h2>Registros y participantes</h2><p>Consulta, contacta y administra cada registro.</p></div>
                    <div className="adminInlineActions"><a className="adminButton adminButton--ghost" href={api.registrations.exportUrl}><HiDownload /> Excel</a><button className="adminButton" onClick={() => navigate("/admin/participants/new")}>Nuevo</button></div>
                </header>
                <form className="adminToolbar" onSubmit={submitSearch}>
                    <div className="adminSearch"><HiOutlineSearch /><input className="adminInput" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Nombre, folio, correo, teléfono o control…" /></div>
                    <select className="adminSelect" value={packageId} onChange={(event) => { setPackageId(event.target.value); setPage(1); }}><option value="">Todos los paquetes</option>{packages.data?.map((item) => <option value={item.id} key={item.id}>{item.name}</option>)}</select>
                    <select className="adminSelect" value={paidFilter} onChange={(event) => { setPaidFilter(event.target.value); setPage(1); }}><option value="">Todos los pagos</option><option value="true">PAGADO</option><option value="false">NO PAGADO</option></select>
                    <button className="adminButton adminButton--ghost" aria-label="Buscar"><HiOutlineSearch /></button>
                </form>

                {selectedPaid.length > 0 && <div className="adminAlert adminParticipants__selectionAlert"><span>{selectedPaid.length} carnet(es) seleccionado(s)</span><button className="adminButton adminButton--small" onClick={() => void api.badges.downloadBatch({ registrationIds: selectedPaid.map((item) => item.id) })}><HiDownload /> Descargar PDF</button></div>}
                {registrations.isError && <div className="adminAlert adminAlert--error">{registrations.error instanceof ApiError ? registrations.error.message : "No fue posible cargar la lista."}</div>}

                <div className="adminParticipants__table">
                    <Table>
                        <table className="table">
                            <thead><tr><th><span className="srOnly">Seleccionar</span></th><th>Folio</th><th>Participante</th><th>Paquete</th><th>Pago</th><th>Contacto</th><th>Asistencias</th><th style={{ textAlign: "right" }}>Acciones</th></tr></thead>
                            <tbody>
                                {rows.map((item) => {
                                    const payment = confirmedPayment(item);
                                    const canDownload = Boolean(payment && item.badge?.status === "ACTIVE");
                                    return (
                                        <tr key={item.id}>
                                            <td><input type="checkbox" checked={selection.has(item.id)} disabled={!canDownload} onChange={() => toggle(item.id)} aria-label={`Seleccionar ${fullName(item)}`} /></td>
                                            <td><b>{item.folio}</b><small className="adminParticipants__secondaryText">{formatDate(item.createdAt)}</small></td>
                                            <td><b>{fullName(item)}</b><small className="adminParticipants__secondaryText">{item.email || item.phone}</small></td>
                                            <td><span className="adminParticipants__packageName" style={{ "--package-color": item.package.color } as React.CSSProperties}>{item.packageNameSnapshot}</span></td>
                                            <td><StatusBadge paid={Boolean(payment)} /></td>
                                            <td><a className="iconButton iconButton--whatsapp" href={whatsappLink(item)} target="_blank" rel="noreferrer" title="Contactar por WhatsApp" aria-label={`Contactar por WhatsApp a ${fullName(item)}`}><BsWhatsapp /></a></td>
                                            <td>{item._count.attendanceRecords}</td>
                                            <td><div className="rowActions"><button className="iconButton" onClick={() => setSelectedId(item.id)} title="Ver detalle" aria-label={`Ver detalle de ${fullName(item)}`}><HiEye /></button><button className="iconButton" disabled={!canDownload} onClick={() => setBadgeRegistration(item)} title="Ver carnet" aria-label={`Ver carnet de ${fullName(item)}`}><HiBadgeCheck /></button></div></td>
                                        </tr>
                                    );
                                })}
                                {!registrations.isLoading && rows.length === 0 && <tr><td colSpan={8}><div className="emptyState"><HiUserGroup /><h3>No hay coincidencias</h3><p>Cambia los filtros o registra un participante.</p></div></td></tr>}
                            </tbody>
                        </table>
                    </Table>
                </div>
                <div className="adminPagination"><span>{registrations.data?.pagination.total ?? 0} registros</span><div className="adminPagination__buttons"><button className="adminButton adminButton--ghost adminButton--small" disabled={page <= 1} onClick={() => setPage((value) => value - 1)}>Anterior</button><span className="adminPagination__page">Página {page} de {registrations.data?.pagination.totalPages || 1}</span><button className="adminButton adminButton--ghost adminButton--small" disabled={page >= (registrations.data?.pagination.totalPages || 1)} onClick={() => setPage((value) => value + 1)}>Siguiente</button></div></div>
            </section>

            <Modal open={Boolean(selectedId)} title="Expediente del participante" description={detail.data?.folio} onClose={() => setSelectedId(null)} wide>
                {detail.isLoading && <div className="emptyState">Cargando expediente…</div>}
                {detail.data && (
                    <>
                        <div className="detailHero"><div className="detailHero__avatar">{detail.data.firstName[0]}{detail.data.lastName[0]}</div><div><h3>{fullName(detail.data)}</h3><p>{detail.data.packageNameSnapshot} · {detail.data.folio}</p></div><div className="detailHero__status"><StatusBadge paid={detailIsPaid} /></div></div>
                        {actionError && <div className="adminAlert adminAlert--error">{actionError}</div>}
                        <div className="detailSections">
                            <section className="detailSection"><h4>Datos personales</h4><dl className="detailList"><div><dt>Correo</dt><dd>{detail.data.email || "—"}</dd></div><div><dt>Teléfono</dt><dd>{detail.data.phone}</dd></div><div><dt>Origen</dt><dd>{detail.data.source === "PUBLIC_FORM" ? "Formulario público" : "Administrador"}</dd></div><div><dt>Institución</dt><dd>{detail.data.isITHStudent ? "Instituto Tecnológico de Hermosillo" : detail.data.institutionName || "No aplica"}</dd></div>{detail.data.isITHStudent && <><div><dt>Control</dt><dd>{detail.data.controlNumber}</dd></div><div><dt>Carrera</dt><dd>{detail.data.career}</dd></div><div><dt>Semestre</dt><dd>{detail.data.semester}</dd></div></>}</dl><button className="adminButton adminButton--ghost adminButton--small detailSection__actions" onClick={() => setEditOpen(true)}><HiOutlinePencil /> Editar</button></section>
                            <section className="detailSection"><h4>Pago</h4><dl className="detailList"><div><dt>Estado</dt><dd><StatusBadge paid={detailIsPaid} /></dd></div><div><dt>Cantidad pagada</dt><dd>{currentPayment ? Number(currentPayment.amount).toLocaleString("es-MX", { style: "currency", currency: "MXN" }) : "—"}</dd></div></dl><div className="adminFormGrid detailSection__paymentForm"><label className="adminField"><span>Cantidad</span><input className="adminInput" type="number" min="0.01" step="0.01" value={paymentAmount} onChange={(event) => setPaymentAmount(event.target.value)} /></label><label className="adminField"><span>Diseño de carnet</span><select className="adminSelect" value={badgeStyle} onChange={(event) => setBadgeStyle(event.target.value as BadgeStyle)}>{badgeStyleOptions.map((style) => <option value={style.value} key={style.value}>{style.label}</option>)}</select></label></div><button className="adminButton adminButton--small detailSection__paymentButton" disabled={!paymentAmount} onClick={savePayment}><HiOutlineCash /> {detailIsPaid ? "Actualizar pago y diseño" : "Marcar como pagado"}</button></section>
                            <section className="detailSection"><h4>Carnet</h4><dl className="detailList"><div><dt>Estado</dt><dd>{detail.data.badge?.status === "ACTIVE" ? "Activo" : "Sin generar"}</dd></div><div><dt>Diseño</dt><dd>{badgeStyleOptions.find((style) => style.value === (detail.data.badge?.style ?? badgeStyle))?.label ?? "Azul"}</dd></div><div><dt>Generado</dt><dd>{detail.data.badge ? formatDate(detail.data.badge.generatedAt) : "—"}</dd></div></dl><div className="adminInlineActions detailSection__actions"><button className="adminButton adminButton--ghost adminButton--small" disabled={!detail.data.badge || !detailIsPaid} onClick={() => setBadgeRegistration(detail.data!)}><HiEye /> Ver</button><button className="adminButton adminButton--ghost adminButton--small" disabled={!detail.data.badge || !detailIsPaid} onClick={() => askPin({ action: "REGENERATE_BADGE", resourceId: detail.data!.id, title: "Regenerar carnet", description: "El código QR anterior dejará de funcionar.", onAuthorized: async (token) => { await run(() => api.badges.regenerate(detail.data!.id, token, badgeStyle), "Carnet regenerado correctamente."); } })}><HiRefresh /> Regenerar</button></div></section>
                            <section className="detailSection"><h4>Acciones</h4><div className="adminInlineActions"><a className="adminButton adminButton--success adminButton--small" href={whatsappLink(detail.data)} target="_blank" rel="noreferrer"><BsWhatsapp /> Contactar</a><button className="adminButton adminButton--danger adminButton--small" onClick={() => askPin({ action: "DELETE_REGISTRATION", resourceId: detail.data!.id, title: "Eliminar registro", description: "El registro se ocultará del panel y el historial se conservará.", onAuthorized: async (token) => { await run(() => api.registrations.remove(detail.data!.id, token), "Registro eliminado."); setSelectedId(null); } })}><HiOutlineTrash /> Eliminar</button></div></section>
                            {detailIsPaid && detail.data.badge && <section className="detailSection detailSection--wide"><h4>Historial de asistencias</h4><div className="timeline">{detail.data.attendanceRecords.map((record) => <div className="timeline__item" key={record.id}><b>{record.attendanceSession.name}</b><span>{formatDate(record.scannedAt)} · {record.source === "MANUAL" ? "Registro manual" : "Código QR"}</span></div>)}{detail.data.attendanceRecords.length === 0 && <span className="timeline__empty">Aún no tiene asistencias registradas.</span>}</div></section>}
                        </div>
                    </>
                )}
            </Modal>

            <Modal open={editOpen} title="Editar participante" description="Los cambios se guardarán después de validar el NIP." onClose={() => setEditOpen(false)}>
                <div className="adminFormGrid"><label className="adminField"><span>Nombre</span><input className="adminInput" value={edit.firstName} onChange={(event) => setEdit((current) => ({ ...current, firstName: event.target.value }))} /></label><label className="adminField"><span>Primer apellido</span><input className="adminInput" value={edit.lastName} onChange={(event) => setEdit((current) => ({ ...current, lastName: event.target.value }))} /></label><label className="adminField"><span>Segundo apellido</span><input className="adminInput" value={edit.secondLastName} onChange={(event) => setEdit((current) => ({ ...current, secondLastName: event.target.value }))} /></label><label className="adminField"><span>Teléfono internacional</span><input className="adminInput" value={edit.phone} onChange={(event) => setEdit((current) => ({ ...current, phone: event.target.value }))} /></label><label className="adminField"><span>Correo</span><input className="adminInput" value={edit.email} onChange={(event) => setEdit((current) => ({ ...current, email: event.target.value }))} /></label><label className="adminField"><span>Paquete</span><select className="adminSelect" value={edit.packageId} onChange={(event) => setEdit((current) => ({ ...current, packageId: event.target.value }))}>{packages.data?.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label><label className="adminField adminField--wide"><span>Notas</span><textarea className="adminTextarea" value={edit.notes} onChange={(event) => setEdit((current) => ({ ...current, notes: event.target.value }))} /></label></div><div className="adminFormActions"><button className="adminButton adminButton--ghost" onClick={() => setEditOpen(false)}>Cancelar</button><button className="adminButton" onClick={saveEdit}>Guardar con NIP</button></div>
            </Modal>

            <BadgeModal registration={badgeRegistration} onClose={() => setBadgeRegistration(null)} onRegenerate={badgeRegistration ? () => askPin({ action: "REGENERATE_BADGE", resourceId: badgeRegistration.id, title: "Regenerar carnet", description: "El código QR anterior dejará de funcionar.", onAuthorized: async (token) => { await run(() => api.badges.regenerate(badgeRegistration.id, token, badgeRegistration.badge?.style), "Carnet regenerado correctamente."); setBadgeRegistration(null); } }) : undefined} />
            <PinConfirmModal request={pinRequest} onClose={() => setPinRequest(null)} />
        </div>
    );
}