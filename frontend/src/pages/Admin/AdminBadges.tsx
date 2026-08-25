import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { HiBadgeCheck, HiDownload, HiEye, HiOutlineCloudUpload, HiOutlinePhotograph } from "react-icons/hi";
import BadgeModal from "../../components/Admin/BadgeModal";
import StatusBadge from "../../components/Admin/StatusBadge";
import Table from "../../components/Admin/Table";
import { api, ApiError } from "../../lib/apiClient";
import type { RegistrationRow } from "../../lib/types";
import "./AdminBadges.css";

export default function AdminBadges() {
    const queryClient = useQueryClient();
    const [packageId, setPackageId] = useState("");
    const [badge, setBadge] = useState<RegistrationRow | null>(null);
    const [uploading, setUploading] = useState<string | null>(null);
    const [message, setMessage] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    const packages = useQuery({ queryKey: ["public-packages"], queryFn: api.public.packages });
    const registrations = useQuery({
        queryKey: ["confirmed-badges", packageId],
        queryFn: () => api.registrations.list({ status: "CONFIRMED", packageId, page: 1, pageSize: 100 }),
    });

    const upload = async (id: string, file?: File) => {
        if (!file) return;
        setUploading(id); setError(null); setMessage(null);
        try {
            await api.badges.updateTemplate(id, file);
            setMessage("Fondo actualizado. Los siguientes carnets usarán la nueva imagen.");
            await queryClient.invalidateQueries({ queryKey: ["public-packages"] });
        } catch (reason) { setError(reason instanceof ApiError ? reason.message : "No se pudo cargar el fondo."); }
        finally { setUploading(null); }
    };

    return (
        <div className="adminPage">
            {message && <div className="adminAlert adminAlert--success">{message}</div>}
            {error && <div className="adminAlert adminAlert--error">{error}</div>}
            <section className="adminPanel">
                <header className="adminPanel__header"><div><h2>Centro de impresión</h2><p>Carnets verticales de 100 × 150 mm, PNG a 300 dpi y PDF carta.</p></div><button className="adminButton" onClick={() => void api.badges.downloadBatch(packageId ? { packageId } : {})}><HiDownload /> Descargar todos</button></header>
                <div className="adminToolbar"><select className="adminSelect" value={packageId} onChange={(event) => setPackageId(event.target.value)}><option value="">Todos los paquetes</option>{packages.data?.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select><span className="adminBadges__toolbarMeta">{registrations.data?.pagination.total ?? 0} carnets confirmados</span></div>
                <div className="adminBadges__table"><Table><table className="table"><thead><tr><th>Folio</th><th>Participante</th><th>Paquete</th><th>Estado</th><th style={{ textAlign: "right" }}>Acciones</th></tr></thead><tbody>{registrations.data?.items.map((item) => <tr key={item.id}><td><b>{item.folio}</b></td><td>{[item.firstName, item.lastName, item.secondLastName].filter(Boolean).join(" ")}</td><td><b style={{ color: item.package.color }}>{item.packageNameSnapshot}</b></td><td>{item.badge ? <StatusBadge status={item.badge.status === "ACTIVE" ? "CONFIRMED" : "REJECTED"} /> : <span>Sin carnet</span>}</td><td><div className="rowActions"><button className="iconButton" disabled={!item.badge} onClick={() => setBadge(item)} title="Vista previa" aria-label="Vista previa"><HiEye /></button><button className="iconButton" disabled={!item.badge} onClick={() => void api.badges.downloadPng(item.id, item.folio)} title="Descargar PNG" aria-label="Descargar PNG"><HiOutlinePhotograph /></button><button className="iconButton" disabled={!item.badge} onClick={() => void api.badges.downloadPdf(item.id, item.folio)} title="Descargar PDF" aria-label="Descargar PDF"><HiDownload /></button></div></td></tr>)}{!registrations.isLoading && !registrations.data?.items.length && <tr><td colSpan={5}><div className="emptyState"><HiBadgeCheck /><h3>Sin carnets activos</h3><p>Confirma un pago y después al participante.</p></div></td></tr>}</tbody></table></Table></div>
            </section>

            <section className="adminPanel adminBadges__packagePanel">
                <header className="adminPanel__header"><div><h2>Fondos por paquete</h2><p>PNG, JPG, WebP o SVG · vertical 2:3 · mínimo 600 × 900 px · máximo 5 MB.</p></div></header>
                <div className="packageUploadGrid">{packages.data?.map((item) => <article className="packageUpload" key={item.id} style={{ borderTop: `4px solid ${item.color}` }}><h3>{item.name}</h3><p>El cambio no modifica la lógica ni el QR.</p><label className={`adminButton adminButton--ghost packageUpload__button ${uploading === item.id ? "is-uploading" : ""}`}><HiOutlineCloudUpload /> {uploading === item.id ? "Subiendo…" : "Reemplazar fondo"}<input type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" hidden disabled={uploading === item.id} onChange={(event) => void upload(item.id, event.target.files?.[0])} /></label></article>)}</div>
            </section>
            <BadgeModal registration={badge} onClose={() => setBadge(null)} />
        </div>
    );
}