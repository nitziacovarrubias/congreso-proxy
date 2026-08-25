import { useState } from "react";
import { HiDownload, HiOutlineDocumentDownload, HiRefresh } from "react-icons/hi";
import { api, ApiError } from "../../lib/apiClient";
import type { RegistrationDetail, RegistrationRow } from "../../lib/types";
import Modal from "./Modal";
import "./BadgeModal.css";

export default function BadgeModal({ registration, onClose, onRegenerate }: {
    registration: RegistrationRow | RegistrationDetail | null;
    onClose: () => void;
    onRegenerate?: () => void;
}) {
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);
    const run = async (action: () => Promise<void>) => {
        setLoading(true); setError(null);
        try { await action(); } catch (reason) { setError(reason instanceof ApiError ? reason.message : "No se pudo descargar el carnet."); } finally { setLoading(false); }
    };
    if (!registration) return null;
    const fullName = [registration.firstName, registration.lastName, registration.secondLastName].filter(Boolean).join(" ");
    return (
        <Modal open title="Carnet del participante" description={`${registration.folio} · ${registration.packageNameSnapshot}`} onClose={onClose} wide>
            <div className="badgeModalMeta"><div><span>Nombre</span><b>{fullName}</b></div><div><span>Estado</span><b>{registration.badge?.status ?? "Sin carnet"}</b></div></div>
            <div className="badgePreview"><img src={api.badges.previewUrl(registration.id)} alt={`Vista previa del carnet de ${fullName}`} /></div>
            {error && <div className="adminAlert adminAlert--error">{error}</div>}
            <div className="adminFormActions adminFormActions--spread">
                <div className="adminInlineActions"><button className="adminButton adminButton--ghost" disabled={loading} onClick={() => void run(() => api.badges.downloadPng(registration.id, registration.folio))}><HiDownload /> PNG</button><button className="adminButton adminButton--ghost" disabled={loading} onClick={() => void run(() => api.badges.downloadPdf(registration.id, registration.folio))}><HiOutlineDocumentDownload /> PDF</button></div>
                <div className="adminInlineActions">{onRegenerate && <button className="adminButton adminButton--ghost" onClick={onRegenerate}><HiRefresh /> Regenerar</button>}<button className="adminButton" onClick={onClose}>Cerrar</button></div>
            </div>
        </Modal>
    );
}