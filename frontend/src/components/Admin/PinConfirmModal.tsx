import { useEffect, useState } from "react";
import { HiLockClosed } from "react-icons/hi";
import { api, ApiError } from "../../lib/apiClient";
import type { ProtectedAction } from "../../lib/types";
import Modal from "./Modal";
import "./PinConfirmModal.css";

export type PinRequest = {
    action: ProtectedAction;
    resourceId: string;
    title: string;
    description: string;
    onAuthorized: (token: string) => Promise<void>;
};

export default function PinConfirmModal({ request, onClose }: { request: PinRequest | null; onClose: () => void }) {
    const [pin, setPin] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        setPin("");
        setError(null);
    }, [request]);

    const submit = async (event: React.FormEvent) => {
        event.preventDefault();
        if (!request) return;
        setLoading(true);
        setError(null);
        try {
            const authorization = await api.auth.authorize(pin, request.action, request.resourceId);
            await request.onAuthorized(authorization.token);
            onClose();
        } catch (reason) {
            setError(reason instanceof ApiError ? reason.message : "No se pudo autorizar la acción.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <Modal open={Boolean(request)} title={request?.title ?? "Confirmar acción"} description={request?.description} onClose={onClose}>
            <form onSubmit={submit} className="pinForm">
                <div className="pinForm__icon"><HiLockClosed /></div>
                <label className="adminField"><span>NIP administrativo</span><input className="adminInput" type="password" inputMode="numeric" autoComplete="one-time-code" value={pin} onChange={(event) => setPin(event.target.value.replace(/\D/g, "").slice(0, 12))} autoFocus required minLength={4} /></label>
                {error && <div className="adminAlert adminAlert--error" role="alert">{error}</div>}
                <div className="adminFormActions"><button type="button" className="adminButton adminButton--ghost" onClick={onClose}>Cancelar</button><button className="adminButton" disabled={loading || pin.length < 4}>{loading ? "Verificando…" : "Autorizar"}</button></div>
            </form>
        </Modal>
    );
}