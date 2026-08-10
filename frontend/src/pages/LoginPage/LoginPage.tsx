import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { HiArrowRight, HiLockClosed, HiOutlineMail, HiShieldCheck } from "react-icons/hi";
import { useAuth } from "../../context/AuthContext";
import { ApiError } from "../../lib/apiClient";
import "./LoginPage.css";

export default function LoginPage() {
    const navigate = useNavigate();
    const location = useLocation() as { state?: { from?: string } };
    const { login } = useAuth();
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const submit = async (event: React.FormEvent) => {
        event.preventDefault();
        setSubmitting(true);
        setError(null);
        try {
            await login(email.trim().toLowerCase(), password);
            navigate(location.state?.from || "/admin", { replace: true });
        } catch (reason) {
            setError(reason instanceof ApiError ? reason.message : "No se pudo iniciar sesión.");
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <main className="portalShell">
            <Link className="portalBack" to="/">← Volver a la landing</Link>
            <section className="portalCard">
                <div className="portalLeft">
                    <div className="portalBrand"><img className="portalLogo" src="/logo.png" alt="PROXY" /><div><div className="portalTitle">PROXY 2026</div><div className="portalSub">Operación del congreso</div></div></div>
                    <div className="portalHeroIcon"><HiShieldCheck /></div>
                    <h1>Panel administrativo</h1>
                    <p>Registros, pagos, carnets y asistencias en un solo lugar.</p>
                    <div className="portalSecurity"><HiLockClosed /><span>Sesión protegida mediante cookie segura y verificación CSRF.</span></div>
                </div>
                <div className="portalRight">
                    <p className="portalEyebrow">ACCESO INTERNO</p>
                    <h2>Iniciar sesión</h2>
                    <p className="portalDescription">Usa las credenciales configuradas por el equipo organizador.</p>
                    <form onSubmit={submit}>
                        <label className="field"><span className="label"><HiOutlineMail /> Correo</span><input className="input" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="admin@proxy.com" type="email" autoComplete="email" required /></label>
                        <label className="field"><span className="label"><HiLockClosed /> Contraseña</span><input className="input" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="••••••••••" type="password" autoComplete="current-password" required /></label>
                        <button className="portalSubmit" disabled={submitting}>{submitting ? "Ingresando…" : <>Entrar <HiArrowRight /></>}</button>
                        {error && <div className="portalAlert" role="alert">{error}</div>}
                    </form>
                </div>
            </section>
        </main>
    );
}