import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, useSearchParams } from "react-router-dom";
import {
    HiArrowLeft,
    HiArrowRight,
    HiCheck,
    HiOutlineAcademicCap,
    HiOutlineBadgeCheck,
    HiOutlineCube,
    HiOutlineIdentification,
    HiOutlineMail,
    HiOutlinePhone,
} from "react-icons/hi";
import { api, ApiError } from "../../lib/apiClient";
import { AVAILABLE_SEMESTERS, CAREERS } from "../../lib/careers";
import { COUNTRY_CODES, countryByIso, nationalDigits } from "../../lib/countryCodes";
import type { AcademicLevel, RegistrationFormData, RegistrationSuccess } from "../../lib/types";
import "./RegistrationPage.css";
import { Helmet } from "react-helmet-async";

type FormState = {
    packageId: string;
    firstName: string;
    lastName: string;
    secondLastName: string;
    email: string;
    countryIso: string;
    phone: string;
    isStudent: boolean | null;
    academicLevel: AcademicLevel;
    isITHStudent: boolean;
    controlNumber: string;
    institutionName: string;
    career: string;
    semester: string;
    privacyConsent: boolean;
    website: string;
};

const initialForm: FormState = {
    packageId: "",
    firstName: "",
    lastName: "",
    secondLastName: "",
    email: "",
    countryIso: "MX",
    phone: "",
    isStudent: null,
    academicLevel: "NOT_APPLICABLE",
    isITHStudent: false,
    controlNumber: "",
    institutionName: "",
    career: CAREERS[0].value,
    semester: String(AVAILABLE_SEMESTERS[0]),
    privacyConsent: false,
    website: "",
};

const steps = [
    { label: "Paquete", icon: HiOutlineCube },
    { label: "Datos", icon: HiOutlineIdentification },
    { label: "Estudios", icon: HiOutlineAcademicCap },
    { label: "Confirmar", icon: HiOutlineBadgeCheck },
];

export default function RegistrationPage() {
    const [searchParams] = useSearchParams();
    const [step, setStep] = useState(1);
    const [form, setForm] = useState<FormState>(initialForm);
    const [error, setError] = useState<string | null>(null);
    const [submitting, setSubmitting] = useState(false);
    const [success, setSuccess] = useState<RegistrationSuccess | null>(null);
    const idempotencyKey = useRef(crypto.randomUUID());

    const packagesQuery = useQuery({ queryKey: ["public-packages"], queryFn: api.public.packages });
    const eventQuery = useQuery({ queryKey: ["public-event"], queryFn: api.public.event });

    useEffect(() => {
        const requested = searchParams.get("package");
        const match = packagesQuery.data?.find((item) => item.slug === requested);
        if (match && !form.packageId) setForm((current) => ({ ...current, packageId: match.id }));
    }, [searchParams, packagesQuery.data, form.packageId]);

    const selectedPackage = packagesQuery.data?.find((item) => item.id === form.packageId);
    const selectedCountry = countryByIso(form.countryIso);
    const fullName = [form.firstName, form.lastName, form.secondLastName].filter(Boolean).join(" ");

    const set = <K extends keyof FormState>(key: K, value: FormState[K]) => {
        setError(null);
        setForm((current) => ({ ...current, [key]: value }));
    };

    const changeCountry = (iso: string) => {
        const country = countryByIso(iso);
        setError(null);
        setForm((current) => ({
            ...current,
            countryIso: iso,
            phone: nationalDigits(current.phone, country.maxDigits),
        }));
    };

    const validateStep = () => {
        if (step === 1 && !form.packageId) return "Selecciona uno de los paquetes disponibles.";
        if (step === 2) {
            if (form.firstName.trim().length < 2) return "Escribe tu nombre.";
            if (form.lastName.trim().length < 2) return "Escribe tu primer apellido.";
            if (!/^\S+@\S+\.\S+$/.test(form.email)) return "Escribe un correo válido.";
            if (form.phone.length < selectedCountry.minDigits || form.phone.length > selectedCountry.maxDigits) {
                return `El teléfono de ${selectedCountry.name} debe contener ${selectedCountry.minDigits === selectedCountry.maxDigits ? selectedCountry.minDigits : `${selectedCountry.minDigits} a ${selectedCountry.maxDigits}`} dígitos.`;
            }
        }
        if (step === 3) {
            if (form.isStudent === null) return "Indica si actualmente eres estudiante.";
            if (form.isStudent && form.academicLevel === "NOT_APPLICABLE") return "Selecciona preparatoria o universidad.";
            if (form.isStudent && form.isITHStudent && !form.controlNumber.trim()) return "Escribe tu número de control.";
            if (form.isStudent && form.isITHStudent && !form.career) return "Selecciona tu carrera.";
            if (form.isStudent && !form.isITHStudent && !form.institutionName.trim()) return "Escribe el nombre de tu institución.";
        }
        if (step === 4 && !form.privacyConsent) return "Debes aceptar el aviso de privacidad.";
        return null;
    };

    const next = () => {
        const validation = validateStep();
        if (validation) return setError(validation);
        setStep((value) => Math.min(4, value + 1));
        window.scrollTo({ top: 0, behavior: "smooth" });
    };

    const submit = async () => {
        const validation = validateStep();
        if (validation) return setError(validation);
        setSubmitting(true);
        setError(null);
        try {
            const data: RegistrationFormData = {
                packageId: form.packageId,
                firstName: form.firstName.trim(),
                lastName: form.lastName.trim(),
                secondLastName: form.secondLastName.trim() || null,
                email: form.email.trim().toLowerCase(),
                phone: `${selectedCountry.dialCode}${form.phone}`,
                isStudent: Boolean(form.isStudent),
                academicLevel: form.isStudent ? form.academicLevel : "NOT_APPLICABLE",
                isITHStudent: Boolean(form.isStudent && form.academicLevel === "UNIVERSITY" && form.isITHStudent),
                controlNumber: form.isITHStudent ? form.controlNumber.trim() : null,
                institutionName: form.isStudent && !form.isITHStudent ? form.institutionName.trim() : null,
                career: form.isITHStudent ? form.career : null,
                semester: form.isITHStudent ? Number(form.semester) : null,
                privacyConsent: true,
                website: form.website,
            };
            setSuccess(await api.public.register(data, idempotencyKey.current));
        } catch (reason) {
            setError(reason instanceof ApiError ? reason.message : "No fue posible enviar tu solicitud. Intenta nuevamente.");
        } finally {
            setSubmitting(false);
        }
    };

    const academicLabel = useMemo(() => {
        if (!form.isStudent) return "No aplica";
        if (form.isITHStudent) return `ITH · ${form.career} · ${form.semester}.º semestre`;
        return `${form.academicLevel === "HIGH_SCHOOL" ? "Preparatoria" : "Universidad"} · ${form.institutionName}`;
    }, [form]);

    if (success) {
        return (
            <main className="registrationPage registrationPage--success">
                <section className="registrationSuccess" aria-live="polite">
                    <div className="registrationSuccess__icon"><HiCheck /></div>
                    <p className="registrationSuccess__eyebrow">REGISTRO COMPLETADO</p>
                    <h1>Tu folio es <span>{success.folio}</span></h1>
                    <p>Tu solicitud se registró correctamente. Conserva este folio para cualquier aclaración.</p>
                    <div className="registrationSuccess__contactNotice">
                        Serás contactado por un integrante del Congreso PROXY para continuar con el proceso de pago y recibir más información.
                    </div>
                    <div className="registrationSuccess__actions">
                        <Link to="/" className="registrationButton registrationButton--ghost">Volver al inicio</Link>
                    </div>
                </section>
            </main>
        );
    }

    return (
        <>
            <Helmet>
                <title>Registro | Congreso PROXY</title>

                <meta
                name="description"
                content="Regístrate para participar en Congreso PROXY 2026."
                />

                <link
                rel="canonical"
                href="https://www.congresoproxy.com/registro"
                />
            </Helmet>
            
            <main className="registrationPage">
                <header className="registrationTopbar">
                    <Link to="/" className="registrationBack"><HiArrowLeft /> Volver</Link>
                    <img src="/logo.png" alt="Congreso PROXY" />
                    <span>{eventQuery.data?.edition ?? "2026"}</span>
                </header>

                <div className="registrationShell">
                    <aside className="registrationIntro">
                        <p className="registrationEyebrow">REGISTRO PROXY</p>
                        <h1>Tu acceso, en cuatro pasos.</h1>
                        <p>Envía tus datos y el equipo del congreso se comunicará contigo para continuar.</p>
                        <ol className="registrationSteps" aria-label="Progreso del registro">
                            {steps.map((item, index) => {
                                const Icon = item.icon;
                                const number = index + 1;
                                return (
                                    <li key={item.label} className={number === step ? "is-active" : number < step ? "is-done" : ""}>
                                        <span>{number < step ? <HiCheck /> : <Icon />}</span>
                                        <div><b>{item.label}</b><small>Paso {number}</small></div>
                                    </li>
                                );
                            })}
                        </ol>
                    </aside>

                    <section className="registrationCard">
                        <div className="registrationCard__progress"><span style={{ width: `${step * 25}%` }} /></div>

                        {step === 1 && (
                            <div className="registrationStepPanel">
                                <div className="registrationHeading"><span>01</span><div><h2>Elige tu paquete</h2><p>Podrás revisar el importe antes de enviar.</p></div></div>
                                {packagesQuery.isLoading && <div className="registrationState">Cargando paquetes…</div>}
                                {packagesQuery.isError && <div className="registrationError">No fue posible cargar los paquetes. Intenta nuevamente.</div>}
                                <div className="registrationPackages">
                                    {packagesQuery.data?.map((item) => (
                                        <button
                                            type="button"
                                            key={item.id}
                                            className={form.packageId === item.id ? "is-selected" : ""}
                                            style={{ "--package-color": item.color } as React.CSSProperties}
                                            onClick={() => set("packageId", item.id)}
                                            aria-pressed={form.packageId === item.id}
                                        >
                                            <span className="registrationPackages__icon"><HiOutlineCube /></span>
                                            <span><b>{item.name}</b><small>{item.description}</small></span>
                                            <strong>{item.price.toLocaleString("es-MX", { style: "currency", currency: item.currency, maximumFractionDigits: 0 })}</strong>
                                            <i><HiCheck /></i>
                                        </button>
                                    ))}
                                </div>
                            </div>
                        )}

                        {step === 2 && (
                            <div className="registrationStepPanel">
                                <div className="registrationHeading"><span>02</span><div><h2>Datos personales</h2><p>Usaremos estos datos para identificar tu solicitud.</p></div></div>
                                <div className="registrationFormGrid">
                                    <label><span>Nombre(s)</span><input value={form.firstName} onChange={(event) => set("firstName", event.target.value)} autoComplete="given-name" /></label>
                                    <label><span>Primer apellido</span><input value={form.lastName} onChange={(event) => set("lastName", event.target.value)} autoComplete="family-name" /></label>
                                    <label><span>Segundo apellido <small>opcional</small></span><input value={form.secondLastName} onChange={(event) => set("secondLastName", event.target.value)} /></label>
                                    <label><span><HiOutlineMail /> Correo</span><input type="email" value={form.email} onChange={(event) => set("email", event.target.value)} autoComplete="email" /></label>
                                    <label className="registrationFormGrid__wide">
                                        <span><HiOutlinePhone /> Teléfono</span>
                                        <div className="phoneInput">
                                            <select value={form.countryIso} onChange={(event) => changeCountry(event.target.value)} aria-label="País y lada">
                                                {COUNTRY_CODES.map((country) => <option key={country.iso} value={country.iso}>{country.flag} {country.dialCode} · {country.name}</option>)}
                                            </select>
                                            <input
                                                inputMode="numeric"
                                                value={form.phone}
                                                onChange={(event) => set("phone", nationalDigits(event.target.value, selectedCountry.maxDigits))}
                                                placeholder={selectedCountry.iso === "MX" ? "662 000 0000" : "Número de teléfono"}
                                                autoComplete="tel-national"
                                            />
                                        </div>
                                    </label>
                                    <label className="registrationHoneypot" aria-hidden="true"><span>Sitio web</span><input tabIndex={-1} autoComplete="off" value={form.website} onChange={(event) => set("website", event.target.value)} /></label>
                                </div>
                            </div>
                        )}

                        {step === 3 && (
                            <div className="registrationStepPanel">
                                <div className="registrationHeading"><span>03</span><div><h2>Información académica</h2><p>Solo mostraremos los campos que correspondan.</p></div></div>
                                <fieldset className="registrationChoice"><legend>¿Actualmente eres estudiante?</legend><div><button type="button" className={form.isStudent === true ? "is-selected" : ""} onClick={() => { set("isStudent", true); if (form.academicLevel === "NOT_APPLICABLE") set("academicLevel", "UNIVERSITY"); }}>Sí</button><button type="button" className={form.isStudent === false ? "is-selected" : ""} onClick={() => { set("isStudent", false); set("academicLevel", "NOT_APPLICABLE"); set("isITHStudent", false); }}>No</button></div></fieldset>
                                {form.isStudent && (
                                    <>
                                        <fieldset className="registrationChoice"><legend>Nivel académico</legend><div><button type="button" className={form.academicLevel === "HIGH_SCHOOL" ? "is-selected" : ""} onClick={() => { set("academicLevel", "HIGH_SCHOOL"); set("isITHStudent", false); }}>Preparatoria</button><button type="button" className={form.academicLevel === "UNIVERSITY" ? "is-selected" : ""} onClick={() => set("academicLevel", "UNIVERSITY")}>Universidad</button></div></fieldset>
                                        {form.academicLevel === "UNIVERSITY" && <fieldset className="registrationChoice"><legend>¿Perteneces al ITH?</legend><div><button type="button" className={form.isITHStudent ? "is-selected" : ""} onClick={() => set("isITHStudent", true)}>Sí, ITH</button><button type="button" className={!form.isITHStudent ? "is-selected" : ""} onClick={() => set("isITHStudent", false)}>Otra institución</button></div></fieldset>}
                                        {form.isITHStudent ? (
                                            <div className="registrationFormGrid">
                                                <label><span>Número de control</span><input value={form.controlNumber} onChange={(event) => set("controlNumber", event.target.value)} /></label>
                                                <label><span>Semestre</span><select value={form.semester} onChange={(event) => set("semester", event.target.value)}>{AVAILABLE_SEMESTERS.map((semester) => <option key={semester} value={semester}>{semester}.º</option>)}</select></label>
                                                <label className="registrationFormGrid__wide"><span>Carrera</span><select value={form.career} onChange={(event) => set("career", event.target.value)}>{CAREERS.map((career) => <option key={career.value} value={career.value}>{career.label}</option>)}</select></label>
                                            </div>
                                        ) : (
                                            <div className="registrationFormGrid"><label className="registrationFormGrid__wide"><span>Institución de procedencia</span><input value={form.institutionName} onChange={(event) => set("institutionName", event.target.value)} placeholder={form.academicLevel === "HIGH_SCHOOL" ? "Nombre de tu preparatoria" : "Nombre de tu universidad"} /></label></div>
                                        )}
                                    </>
                                )}
                            </div>
                        )}

                        {step === 4 && (
                            <div className="registrationStepPanel">
                                <div className="registrationHeading"><span>04</span><div><h2>Confirma tu solicitud</h2><p>Revisa el resumen antes de enviarlo.</p></div></div>
                                <dl className="registrationSummary">
                                    <div><dt>Nombre</dt><dd>{fullName}</dd></div>
                                    <div><dt>Paquete</dt><dd>{selectedPackage?.name}</dd></div>
                                    <div><dt>Importe</dt><dd>{selectedPackage?.price.toLocaleString("es-MX", { style: "currency", currency: "MXN" })}</dd></div>
                                    <div><dt>Teléfono</dt><dd>{selectedCountry.flag} {selectedCountry.dialCode} {form.phone}</dd></div>
                                    <div className="registrationSummary__wide"><dt>Información académica</dt><dd>{academicLabel}</dd></div>
                                </dl>
                                <div className="registrationConsents">
                                    <label><input type="checkbox" checked={form.privacyConsent} onChange={(event) => set("privacyConsent", event.target.checked)} /><span>Acepto el <Link to="/legal#privacidad" target="_blank">aviso de privacidad</Link>.</span></label>
                                </div>
                                <div className="registrationNotice">Después de enviar tus datos, un integrante del Congreso PROXY se comunicará contigo para continuar con el pago.</div>
                            </div>
                        )}

                        {error && <div className="registrationError" role="alert">{error}</div>}
                        <div className="registrationActions">
                            <button type="button" className="registrationButton registrationButton--ghost" onClick={() => setStep((value) => Math.max(1, value - 1))} disabled={step === 1 || submitting}><HiArrowLeft /> Anterior</button>
                            {step < 4 ? <button type="button" className="registrationButton" onClick={next}>Continuar <HiArrowRight /></button> : <button type="button" className="registrationButton" onClick={submit} disabled={submitting}>{submitting ? "Enviando…" : "Enviar solicitud"} <HiCheck /></button>}
                        </div>
                    </section>
                </div>
            </main>
        </>
    );
}
