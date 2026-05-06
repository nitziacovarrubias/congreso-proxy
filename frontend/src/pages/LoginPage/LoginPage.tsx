import { useState } from "react";
import { useNavigate } from "react-router-dom";
import "./LoginPage.css";
import { setAuth } from "../../lib/auth";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:4000";
const LOGO_SRC = "/logo.png";

export default function LoginPage() {
    const nav = useNavigate();
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const [err, setErr] = useState<string | null>(null);
    const [roleMsg, setRoleMsg] = useState<string | null>(null);

    const onSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setErr(null);
        setRoleMsg(null);
        setSubmitting(true);

        try {
            const res = await fetch(`${API_URL}/auth/login`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email: email.trim().toLowerCase(), password }),
            });

            if (!res.ok) {
                let msg = "No se pudo iniciar sesión";
                try {
                    const data = await res.json();
                    msg = data?.message || msg;
                } catch { }
                throw new Error(msg);
            }

            const data = await res.json(); // { token, user: { id,email,role } }
            setAuth(data.token, data.user);

            const r = data.user.role === "ADMIN" ? "ADMIN" : "STAFF";
            setRoleMsg(`Iniciaste como ${r}`);

            nav(r === "ADMIN" ? "/admin" : "/staff", { replace: true });
        } catch (e: any) {
            setErr(e?.message || "Error al iniciar sesión");
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="portalShell">
            <div className="portalCard">
                <div className="portalLeft">
                    <div className="portalBrand">
                        <img className="portalLogo" src={LOGO_SRC} alt="Proxy" />
                        <div>
                            <div className="portalTitle">PROXY 2026</div>
                            <div className="portalSub">Portal de Admin / Staff</div>
                        </div>
                    </div>

                    <div style={{ marginTop: 18, color: "rgba(255,255,255,.75)", fontSize: 14, lineHeight: 1.5 }}>
                        Inicia sesión para crear participantes, generar gafetes y registrar accesos/asistencias.
                    </div>

                    {roleMsg && <div className="alert" style={{ marginTop: 14 }}>{roleMsg}</div>}
                </div>

                <div className="portalRight">
                    <h3 className="h">Iniciar sesión</h3>
                    <p className="p">El sistema detecta automáticamente si eres ADMIN o STAFF.</p>

                    <form onSubmit={onSubmit}>
                        <div className="field">
                            <div className="label">Correo</div>
                            <input
                                className="input"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                placeholder="admin@proxy.com"
                                autoComplete="email"
                            />
                        </div>

                        <div className="field">
                            <div className="label">Contraseña</div>
                            <input
                                className="input"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                placeholder="••••••••"
                                type="password"
                                autoComplete="current-password"
                            />
                        </div>

                        <button className="btn" disabled={submitting}>
                            {submitting ? "Ingresando..." : "Entrar"}
                        </button>

                        {err && <div className="alert">{err}</div>}
                    </form>
                </div>
            </div>
        </div>
    );
}
