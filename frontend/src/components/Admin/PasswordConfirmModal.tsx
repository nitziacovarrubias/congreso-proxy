import { useEffect, useRef, useState } from "react";
import { HiLockClosed } from "react-icons/hi";
import { api, ApiError } from "../../lib/apiClient";
import type { ProtectedAction } from "../../lib/types";
import Modal from "./Modal";

export type PasswordRequest = {
  action: ProtectedAction;
  resourceId: string;
  title: string;
  description: string;
  onAuthorized: (token: string) => Promise<void>;
};

export default function PasswordConfirmModal({ request, onClose }: { request: PasswordRequest | null; onClose: () => void }) {
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const busy = useRef(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => { setPassword(""); setError(null); }, [request]);
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!request || busy.current) return;
    busy.current = true;
    setLoading(true); setError(null);
    try {
      const authorization = await api.auth.authorize(password, request.action, request.resourceId);
      await request.onAuthorized(authorization.token);
      onClose();
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : "No se pudo autorizar la acción.");
    } finally { busy.current = false; setLoading(false); }
  };
  const cancel = () => { if (!busy.current) onClose(); };
  return <Modal open={Boolean(request)} title={request?.title ?? "Confirmar acción"} description={request?.description} onClose={cancel}>
    <form onSubmit={submit} className="pinForm">
      <div className="pinForm__icon"><HiLockClosed /></div>
      <label className="adminField"><span>Contraseña de tu cuenta</span><input type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} autoFocus required disabled={loading} /></label>
      {error && <div className="adminAlert adminAlert--error" role="alert">{error}</div>}
      <div className="adminFormActions"><button type="button" className="adminButton adminButton--ghost" onClick={cancel} disabled={loading}>Cancelar</button><button className="adminButton" disabled={loading || !password}>{loading ? "Verificando…" : "Autorizar"}</button></div>
    </form>
  </Modal>;
}
