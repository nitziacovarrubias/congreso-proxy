import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { HiArrowRight, HiLockClosed, HiOutlineMail } from "react-icons/hi";
import { useAuth } from "../../context/AuthContext";
import { ApiError } from "../../lib/apiClient";
import "./LoginPage.css";
import { Helmet } from "react-helmet-async";
export default function LoginPage() {
    const navigate = useNavigate();
    const location = useLocation() as { state?: { from?: string } };
    const { login } = useAuth();
    
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [touched, setTouched] = useState<{ email?: boolean; password?: boolean }>({});

    // Validaciones básicas
    const isEmailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    const isPasswordValid = password.length >= 6;
    const isFormValid = email.trim() && password && isEmailValid && isPasswordValid;

    const handleBlur = (field: 'email' | 'password') => {
        setTouched(prev => ({ ...prev, [field]: true }));
    };

    const submit = async (event: React.FormEvent) => {
        event.preventDefault();
        
        // Marcar todos como tocados antes de validar
        setTouched({ email: true, password: true });
        
        // Validación local rápida
        if (!isFormValid) {
            setError("Por favor, completa correctamente los campos requeridos.");
            return;
        }

        setSubmitting(true);
        setError(null);

        try {
            await login(email.trim().toLowerCase(), password);
            navigate(location.state?.from || "/admin", { replace: true });
        } catch (reason) {
            const errorMessage = reason instanceof ApiError 
                ? reason.message 
                : "Credenciales inválidas. Intenta de nuevo.";
            setError(errorMessage);
            setSubmitting(false);
        }
    };

    return (
        <>
            <Helmet>
                <title>Acceso administrativo | Congreso PROXY</title>
                <meta name="robots" content="noindex, nofollow" />
            </Helmet>
            
            <main className="portalShell">
                <Link className="portalBack" to="/">
                    ← Volver al inicio
                </Link>
                
                <section className="portalCard">
                    {/* Logo en esquina superior izquierda */}
                    <div className="portalBrand">
                        <img className="portalLogo" src="/logo_navbar.png" alt="PROXY" />
                        <div>
                            <div className="portalTitle">PROXY</div>
                            <div className="portalSub">2026</div>
                        </div>
                    </div>

                    <div className="portalRight">
                        <h2>Inicia sesión</h2>
                        <form onSubmit={submit} noValidate>
                            {/* Campo Email */}
                            <label className="field">
                                <span className="label">
                                    <HiOutlineMail /> Correo electrónico
                                </span>
                                <input
                                    className="input"
                                    type="email"
                                    value={email}
                                    onChange={(e) => {
                                        setEmail(e.target.value);
                                        setError(null);
                                    }}
                                    onBlur={() => handleBlur('email')}
                                    placeholder="congreso.proxy@hermosillo.tecnm.mx"
                                    autoComplete="email"
                                    required
                                    disabled={submitting}
                                    aria-label="Correo electrónico"
                                    aria-invalid={touched.email && !isEmailValid}
                                    aria-describedby={touched.email && !isEmailValid ? "email-error" : undefined}
                                />
                                {touched.email && !isEmailValid && email && (
                                    <small id="email-error" style={{ color: '#ffa6a6', fontSize: '0.75rem' }}>
                                        Ingresa un correo válido
                                    </small>
                                )}
                            </label>

                            {/* Campo Contraseña */}
                            <label className="field">
                                <span className="label">
                                    <HiLockClosed /> Contraseña
                                </span>
                                <input
                                    className="input"
                                    type="password"
                                    value={password}
                                    onChange={(e) => {
                                        setPassword(e.target.value);
                                        setError(null);
                                    }}
                                    onBlur={() => handleBlur('password')}
                                    placeholder="••••••••••"
                                    autoComplete="current-password"
                                    required
                                    disabled={submitting}
                                    aria-label="Contraseña"
                                    aria-invalid={touched.password && !isPasswordValid}
                                    aria-describedby={touched.password && !isPasswordValid ? "password-error" : undefined}
                                />
                                {touched.password && !isPasswordValid && password && (
                                    <small id="password-error" style={{ color: '#ffa6a6', fontSize: '0.75rem' }}>
                                        Mínimo 6 caracteres
                                    </small>
                                )}
                            </label>

                            {/* Botón Submit */}
                            <button
                                className="portalSubmit"
                                disabled={submitting || !email || !password}
                                type="submit"
                                aria-busy={submitting}
                            >
                                {submitting ? (
                                    <>
                                        <span>Ingresando…</span>
                                    </>
                                ) : (
                                    <>
                                        <span>Entrar</span>
                                        <HiArrowRight style={{ fontSize: '1.1rem' }} />
                                    </>
                                )}
                            </button>

                            {/* Mensaje de error */}
                            {error && (
                                <div className="portalAlert" role="alert">
                                    <span>{error}</span>
                                </div>
                            )}
                        </form>

                    </div>
                </section>
            </main>
        </>
    );
}
