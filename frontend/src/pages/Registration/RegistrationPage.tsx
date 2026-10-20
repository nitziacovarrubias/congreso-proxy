import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, useSearchParams } from "react-router-dom";
import {
    HiArrowLeft,
    HiArrowRight,
    HiCheck,
    HiExclamationCircle,
    HiOutlineAcademicCap,
    HiOutlineBadgeCheck,
    HiOutlineCube,
    HiOutlineIdentification,
    HiOutlineMail,
    HiOutlinePhone,
    HiOutlineSearch,
    HiOutlineLocationMarker,
} from "react-icons/hi";
import { Helmet } from "react-helmet-async";

import { api, ApiError } from "../../lib/apiClient";
import {
    AVAILABLE_SEMESTERS,
    CAREERS,
} from "../../lib/careers";
import {
    COUNTRY_CODES,
    countryByIso,
    nationalDigits,
} from "../../lib/countryCodes";

import type {
    AcademicLevel,
    RegistrationFormData,
    RegistrationSuccess,
} from "../../lib/types";

import InstitutionInput from "../../components/InstitutionInput";
import { L5_MAPS_URL, NSS_URL } from "../../lib/institutions";
import { isHighSchoolPackage } from "../../lib/packages";

import "./RegistrationPage.css";

const REGISTRATION_TOKEN_KEY =
    "proxy_public_registration_token";

const MEGABYTE_PUBLIC_PRICE = 600;

function isEnabledPublicPackage(slug = "") {
    return isHighSchoolPackage(slug) || slug.toLowerCase() === "megabyte";
}

function isSoldOutPublicPackage(slug = "") {
    return ["gigabyte", "terabyte", "petabyte"].includes(slug.toLowerCase());
}

function publicPackageDescription(slug: string, description?: string | null) {
    if (slug.toLowerCase() === "megabyte") {
        return "Acceso completo a conferencias, talleres, visitas industriales y eventos sociales.";
    }

    return description;
}

function publicPackagePrice(slug: string, price: number) {
    return slug.toLowerCase() === "megabyte" ? MEGABYTE_PUBLIC_PRICE : price;
}

function createRegistrationToken() {
    const bytes = new Uint8Array(32);

    crypto.getRandomValues(bytes);

    return Array.from(
        bytes,
        (byte) =>
            byte
                .toString(16)
                .padStart(2, "0")
    ).join("");
}

function readRegistrationToken() {
    try {
        return window.localStorage.getItem(
            REGISTRATION_TOKEN_KEY
        );
    } catch {
        return null;
    }
}

function storeRegistrationToken(
    token: string
) {
    try {
        window.localStorage.setItem(
            REGISTRATION_TOKEN_KEY,
            token
        );
    } catch {
        // El registro sigue siendo válido si el navegador bloquea el almacenamiento local.
    }
}

function removeRegistrationToken() {
    try {
        window.localStorage.removeItem(
            REGISTRATION_TOKEN_KEY
        );
    } catch {
        // No hay datos locales que limpiar si el almacenamiento está bloqueado.
    }
}

function publicStatusLabel(
    status: RegistrationSuccess["status"]
) {
    if (status === "CONFIRMED") {
        return "Pago confirmado";
    }

    if (
        status === "CANCELLED" ||
        status === "REJECTED"
    ) {
        return "Requiere atención";
    }

    return "Registro recibido";
}

function registrationDate(value: string) {
    return new Intl.DateTimeFormat(
        "es-MX",
        {
            dateStyle: "long",
            timeZone:
                "America/Hermosillo",
        }
    ).format(new Date(value));
}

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
    nss: string;
    semester: string;
    privacyConsent: boolean;
    website: string;
};

type FieldErrors = Partial<
    Record<keyof FormState, string>
>;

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
    nss: "",
    semester: String(AVAILABLE_SEMESTERS[0]),
    privacyConsent: false,
    website: "",
};

const steps = [
    {
        label: "Paquete",
        icon: HiOutlineCube,
    },
    {
        label: "Datos",
        icon: HiOutlineIdentification,
    },
    {
        label: "Estudios",
        icon: HiOutlineAcademicCap,
    },
    {
        label: "Confirmar",
        icon: HiOutlineBadgeCheck,
    },
];

function academicFieldsForPackage(current: FormState, slug: string): FormState {
    if (isHighSchoolPackage(slug)) return {
        ...current, isStudent: true, academicLevel: "HIGH_SCHOOL", isITHStudent: false,
        institutionName: current.academicLevel === "HIGH_SCHOOL" ? current.institutionName : "",
    };
    if (current.academicLevel === "HIGH_SCHOOL") return {
        ...current, academicLevel: "UNIVERSITY", isITHStudent: false, institutionName: "",
    };
    return current;
}

export default function RegistrationPage() {
    const [searchParams] = useSearchParams();

    const [step, setStep] = useState(1);

    const [form, setForm] =
        useState<FormState>(initialForm);

    const [error, setError] =
        useState<string | null>(null);

    const [fieldErrors, setFieldErrors] =
        useState<FieldErrors>({});

    const [academicNotice, setAcademicNotice] = useState<string | null>(null);

    const [submitting, setSubmitting] =
        useState(false);

    const [success, setSuccess] =
        useState<RegistrationSuccess | null>(
            null
        );

    const idempotencyKey = useRef(
        crypto.randomUUID()
    );

    const [storedToken, setStoredToken] =
        useState(readRegistrationToken);

    const registrationToken = useRef(
        storedToken ||
            createRegistrationToken()
    );

    const packagesQuery = useQuery({
        queryKey: ["public-packages"],
        queryFn: api.public.packages,
    });

    const eventQuery = useQuery({
        queryKey: ["public-event"],
        queryFn: api.public.event,
    });

    const existingRegistrationQuery =
        useQuery({
            queryKey: [
                "public-registration-current",
                storedToken,
            ],
            queryFn: () =>
                api.public.currentRegistration(
                    storedToken!
                ),
            enabled:
                Boolean(storedToken) &&
                !success,
            retry: false,
            staleTime: 60_000,
        });

    useEffect(() => {
        const reason =
            existingRegistrationQuery.error;

        if (
            reason instanceof ApiError &&
            (reason.status === 401 ||
                reason.status === 404)
        ) {
            removeRegistrationToken();
            setStoredToken(null);
            registrationToken.current =
                createRegistrationToken();
        }
    }, [existingRegistrationQuery.error]);

    useEffect(() => {
        const requested =
            searchParams.get("package");

        const match =
            packagesQuery.data?.find(
                (item) =>
                    item.slug === requested &&
                    isEnabledPublicPackage(item.slug)
            );

        if (
            match &&
            !form.packageId
        ) {
            setForm((current) => ({
                ...academicFieldsForPackage(current, match.slug),
                packageId: match.id,
            }));
        }
    }, [
        searchParams,
        packagesQuery.data,
        form.packageId,
    ]);

    const selectedPackage =
        packagesQuery.data?.find(
            (item) =>
                item.id === form.packageId
        );

    const highSchoolPackage = isHighSchoolPackage(selectedPackage?.slug);
    const selectPackage = (id: string) => {
        const item = packagesQuery.data?.find((pkg) => pkg.id === id);
        if (!item || !isEnabledPublicPackage(item.slug)) return;
        setError(null);
        setFieldErrors({});
        setForm((current) => ({ ...academicFieldsForPackage(current, item.slug), packageId: id }));
    };

    const selectedCountry =
        countryByIso(form.countryIso);

    const fullName = [
        form.firstName,
        form.lastName,
        form.secondLastName,
    ]
        .filter(Boolean)
        .join(" ");

    const set = <
        K extends keyof FormState,
    >(
        key: K,
        value: FormState[K]
    ) => {
        setError(null);

        setFieldErrors((current) => ({
            ...current,
            [key]: undefined,
        }));

        setForm((current) => ({
            ...current,
            [key]: value,
        }));
    };

    const selectAcademicLevel = (level: AcademicLevel) => {
        if (highSchoolPackage && level === "UNIVERSITY") {
            setAcademicNotice(`Seleccionaste ${selectedPackage?.name}, un paquete para preparatoria. Para elegir universidad, cambia el paquete en el paso 1.`);
            return;
        }
        if (!highSchoolPackage && level === "HIGH_SCHOOL") {
            setAcademicNotice(`Seleccionaste ${selectedPackage?.name}, un paquete para universidad. Para elegir preparatoria, cambia el paquete en el paso 1.`);
            return;
        }
        setAcademicNotice(null);
        set("academicLevel", level);
        if (level === "HIGH_SCHOOL") set("isITHStudent", false);
    };

    const changeCountry = (
        iso: string
    ) => {
        const country =
            countryByIso(iso);

        setError(null);

        setFieldErrors((current) => ({
            ...current,
            phone: undefined,
            countryIso: undefined,
        }));

        setForm((current) => ({
            ...current,
            countryIso: iso,
            phone: nationalDigits(
                current.phone,
                country.maxDigits
            ),
        }));
    };

    const validateStep = () => {
        const errors: FieldErrors = {};

        if (step === 1) {
            if (!form.packageId) {
                errors.packageId =
                    "Selecciona uno de los paquetes disponibles.";
            }
        }

        if (step === 2) {
            if (
                form.firstName
                    .trim()
                    .length < 2
            ) {
                errors.firstName =
                    "Escribe tu nombre.";
            }

            if (
                form.lastName
                    .trim()
                    .length < 2
            ) {
                errors.lastName =
                    "Escribe tu primer apellido.";
            }

            if (
                !/^\S+@\S+\.\S+$/.test(
                    form.email
                )
            ) {
                errors.email =
                    "Escribe un correo electrónico válido.";
            }

            if (
                form.phone.length <
                    selectedCountry.minDigits ||
                form.phone.length >
                    selectedCountry.maxDigits
            ) {
                errors.phone =
                    `El teléfono debe contener ${
                        selectedCountry.minDigits ===
                        selectedCountry.maxDigits
                            ? selectedCountry.minDigits
                            : `${selectedCountry.minDigits} a ${selectedCountry.maxDigits}`
                    } dígitos.`;
            }
        }

        if (step === 3) {
            if (
                form.isStudent === null
            ) {
                errors.isStudent =
                    "Indica si actualmente eres estudiante.";
            }

            if (
                form.isStudent &&
                form.academicLevel ===
                    "NOT_APPLICABLE"
            ) {
                errors.academicLevel =
                    "Selecciona preparatoria o universidad.";
            }

            if (
                form.isStudent &&
                form.isITHStudent &&
                !form.controlNumber.trim()
            ) {
                errors.controlNumber =
                    "Escribe tu número de control.";
            }

            if (
                form.isStudent &&
                form.isITHStudent &&
                !form.career
            ) {
                errors.career =
                    "Selecciona tu carrera.";
            }

            if (form.isStudent && form.isITHStudent && !/^\d{11}$/.test(form.nss)) {
                errors.nss = "Escribe tu NSS de 11 dígitos.";
            }

            if (
                form.isStudent &&
                !form.isITHStudent &&
                !form.institutionName.trim()
            ) {
                errors.institutionName =
                    "Escribe el nombre de tu institución.";
            }
        }

        if (
            step === 4 &&
            !form.privacyConsent
        ) {
            errors.privacyConsent =
                "Debes aceptar el aviso de privacidad.";
        }

        setFieldErrors(errors);

        if (
            Object.keys(errors).length > 0
        ) {
            setError(
                "Revisa los campos marcados en rojo."
            );

            return false;
        }

        setError(null);

        return true;
    };

    const next = () => {
        if (!validateStep()) return;

        setStep((value) =>
            Math.min(4, value + 1)
        );

        window.scrollTo({
            top: 0,
            behavior: "smooth",
        });
    };

    const previous = () => {
        setError(null);
        setFieldErrors({});

        setStep((value) =>
            Math.max(1, value - 1)
        );

        window.scrollTo({
            top: 0,
            behavior: "smooth",
        });
    };

    const submit = async () => {
        if (!validateStep()) return;

        setSubmitting(true);
        setError(null);

        try {
            const data: RegistrationFormData =
                {
                    packageId:
                        form.packageId,

                    firstName:
                        form.firstName.trim(),

                    lastName:
                        form.lastName.trim(),

                    secondLastName:
                        form.secondLastName.trim() ||
                        null,

                    email:
                        form.email
                            .trim()
                            .toLowerCase(),

                    phone:
                        `${selectedCountry.dialCode}${form.phone}`,

                    isStudent:
                        Boolean(
                            form.isStudent
                        ),

                    academicLevel:
                        form.isStudent
                            ? form.academicLevel
                            : "NOT_APPLICABLE",

                    isITHStudent:
                        Boolean(
                            form.isStudent &&
                            form.academicLevel ===
                                "UNIVERSITY" &&
                            form.isITHStudent
                        ),

                    controlNumber:
                        form.isStudent &&
                        form.isITHStudent
                            ? form.controlNumber.trim()
                            : null,

                    nss: form.isStudent && form.isITHStudent ? form.nss : null,

                    institutionName:
                        form.isStudent &&
                        !form.isITHStudent
                            ? form.institutionName.trim()
                            : null,

                    career:
                        form.isStudent &&
                        form.isITHStudent
                            ? form.career
                            : null,

                    semester:
                        form.isStudent &&
                        form.isITHStudent
                            ? Number(
                                  form.semester
                              )
                            : null,

                    privacyConsent: true,

                    website:
                        form.website,
                };

            storeRegistrationToken(
                registrationToken.current
            );

            const result =
                await api.public.register(
                    data,
                    idempotencyKey.current,
                    registrationToken.current
                );

            storeRegistrationToken(
                result.registrationToken
            );

            setStoredToken(
                result.registrationToken
            );

            setSuccess(result);
        } catch (reason) {
            setError(
                reason instanceof ApiError
                    ? reason.message
                    : "No fue posible enviar tu solicitud. Intenta nuevamente."
            );
        } finally {
            setSubmitting(false);
        }
    };

    const academicLabel =
        useMemo(() => {
            if (!form.isStudent) {
                return "No aplica";
            }

            if (form.isITHStudent) {
                const careerLabel =
                    CAREERS.find(
                        (career) =>
                            career.value ===
                            form.career
                    )?.label ??
                    form.career;

                return `ITH · ${careerLabel} · ${form.semester}.º semestre`;
            }

            return `${
                form.academicLevel ===
                "HIGH_SCHOOL"
                    ? "Preparatoria"
                    : "Universidad"
            } · ${
                form.institutionName
            }`;
        }, [form]);

    /* =====================================================
       SUCCESS
    ===================================================== */

    const tokenWasRejected =
        existingRegistrationQuery.error instanceof
            ApiError &&
        (existingRegistrationQuery.error
            .status === 401 ||
            existingRegistrationQuery.error
                .status === 404);

    if (
        storedToken &&
        existingRegistrationQuery.isLoading
    ) {
        return (
            <main className="registrationPage registrationPage--success">
                <section
                    className="registrationSuccess registrationSuccess--checking"
                    aria-live="polite"
                >
                    <div className="registrationSuccess__loader" />

                    <p className="registrationSuccess__eyebrow">
                        COMPROBANDO REGISTRO
                    </p>

                    <h1>
                        Estamos verificando
                        este navegador
                    </h1>

                    <p>
                        Esto tomará solo un
                        momento.
                    </p>
                </section>
            </main>
        );
    }

    if (
        storedToken &&
        existingRegistrationQuery.isError &&
        !tokenWasRejected
    ) {
        return (
            <main className="registrationPage registrationPage--success">
                <section
                    className="registrationSuccess"
                    role="alert"
                >
                    <div className="registrationSuccess__icon registrationSuccess__icon--info">
                        <HiOutlineBadgeCheck />
                    </div>

                    <p className="registrationSuccess__eyebrow">
                        VERIFICACIÓN PENDIENTE
                    </p>

                    <h1>
                        No pudimos consultar tu
                        registro
                    </h1>

                    <p>
                        Para evitar una solicitud
                        duplicada, vuelve a
                        intentarlo cuando tengas
                        conexión.
                    </p>

                    <div className="registrationSuccess__actions">
                        <button
                            type="button"
                            className="registrationButton"
                            onClick={() =>
                                void existingRegistrationQuery.refetch()
                            }
                        >
                            Intentar nuevamente
                        </button>

                        <Link
                            to="/"
                            className="registrationButton registrationButton--ghost"
                        >
                            <HiArrowLeft />
                            Volver al inicio
                        </Link>
                    </div>
                </section>
            </main>
        );
    }

    const existingRegistration =
        existingRegistrationQuery.data;

    const receipt =
        success ?? existingRegistration;

    if (receipt) {
        const restored =
            !success &&
            Boolean(existingRegistration);

        return (
            <main className="registrationPage registrationPage--success">
                <section
                    className="registrationSuccess"
                    aria-live="polite"
                >
                    <div className="registrationSuccess__icon">
                        {restored ? (
                            <HiOutlineBadgeCheck />
                        ) : (
                            <HiCheck />
                        )}
                    </div>

                    <p className="registrationSuccess__eyebrow">
                        {restored
                            ? "REGISTRO COMPLETADO"
                            : "REGISTRO COMPLETADO"}
                    </p>

                    <h1>
                        {restored
                            ? "Ya te registraste"
                            : "Tu folio es"}{" "}
                        <span>
                            {receipt.folio}
                        </span>
                    </h1>

                    <p>
                        {restored
                            ? "Se encontró una solicitud de registro en este navegador."
                            : "Tu solicitud se registró correctamente. Conserva este folio para cualquier aclaración."}
                    </p>

                    <dl className="registrationSuccess__meta">
                        <div>
                            <dt>Paquete</dt>
                            <dd>
                                {receipt.package}
                            </dd>
                        </div>

                        <div>
                            <dt>Estado</dt>
                            <dd>
                                {publicStatusLabel(
                                    receipt.status
                                )}
                            </dd>
                        </div>

                        <div>
                            <dt>
                                Fecha de registro
                            </dt>
                            <dd>
                                {registrationDate(
                                    receipt.createdAt
                                )}
                            </dd>
                        </div>
                    </dl>

                    {["PENDING_CONTACT", "PAYMENT_PENDING", "PAYMENT_REVIEW"].includes(receipt.status) && (
                        <div className="registrationSuccess__contactNotice">
                            Acude al edificio L5 del ITH, de lunes a viernes de 11:00 a. m. a 3:00 p. m., para realizar tu pago y obtener tu recibo.{" "}
                            <a className="institutionHelpLink" href={L5_MAPS_URL} target="_blank" rel="noopener noreferrer">
                                <HiOutlineLocationMarker aria-hidden="true" /> Ver ubicación en Google Maps
                            </a>
                        </div>
                    )}


                    <div className="registrationSuccess__actions">
                        <Link
                            to="/"
                            className="registrationButton registrationButton--ghost"
                        >
                            <HiArrowLeft />
                            Volver al inicio
                        </Link>
                    </div>
                </section>
            </main>
        );
    }

    return (
        <>
            <Helmet>
                <title>
                    Registro | Congreso
                    PROXY
                </title>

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

                {/* =================================================
                    TOP BAR
                ================================================= */}

                <header className="registrationTopbar">
                    <Link
                        to="/"
                        className="registrationBack"
                    >
                        <HiArrowLeft />
                        Volver
                    </Link>

                    <div className="registrationBrand">
                        <img
                            src="/logo.png"
                            alt="Congreso PROXY"
                        />

                        <span>
                            {eventQuery.data
                                ?.edition ??
                                "2026"}
                        </span>
                    </div>
                </header>

                <div className="registrationShell">

                    {/* =================================================
                        INTRO / STEPS
                    ================================================= */}

                    <aside className="registrationIntro">
                        <p className="registrationEyebrow">
                            REGISTRO PROXY
                        </p>

                        <h1>
                            Tu acceso, en
                            cuatro pasos.
                        </h1>

                        <p>
                            Envía tus datos y acude al edificio L5 del ITH para realizar tu pago.
                        </p>

                        <ol
                            className="registrationSteps"
                            aria-label="Progreso del registro"
                        >
                            {steps.map(
                                (
                                    item,
                                    index
                                ) => {
                                    const Icon =
                                        item.icon;

                                    const number =
                                        index +
                                        1;

                                    const className =
                                        number ===
                                        step
                                            ? "is-active"
                                            : number <
                                                step
                                              ? "is-done"
                                              : "";

                                    return (
                                        <li
                                            key={
                                                item.label
                                            }
                                            className={
                                                className
                                            }
                                        >
                                            <span>
                                                {number <
                                                step ? (
                                                    <HiCheck />
                                                ) : (
                                                    <Icon />
                                                )}
                                            </span>

                                            <div>
                                                <b>
                                                    {
                                                        item.label
                                                    }
                                                </b>

                                                <small>
                                                    Paso{" "}
                                                    {
                                                        number
                                                    }
                                                </small>
                                            </div>
                                        </li>
                                    );
                                }
                            )}
                        </ol>
                    </aside>

                    {/* =================================================
                        CARD
                    ================================================= */}

                    <section className="registrationCard">
                        <div className="registrationCard__progress">
                            <span
                                style={{
                                    width: `${step * 25}%`,
                                }}
                            />
                        </div>

                        {/* =============================================
                            PASO 1
                        ============================================= */}

                        {step === 1 && (
                            <div className="registrationStepPanel">
                                <div className="registrationHeading">
                                    <span>
                                        01
                                    </span>

                                    <div>
                                        <h2>
                                            Elige tu
                                            paquete
                                        </h2>

                                        <p>
                                            Selecciona
                                            la
                                            experiencia
                                            que quieres
                                            vivir en
                                            PROXY.
                                        </p>
                                    </div>
                                </div>

                                {packagesQuery.isLoading && (
                                    <div className="registrationState">
                                        Cargando
                                        paquetes…
                                    </div>
                                )}

                                {packagesQuery.isError && (
                                    <div className="registrationError">
                                        No fue
                                        posible
                                        cargar los
                                        paquetes.
                                        Intenta
                                        nuevamente.
                                    </div>
                                )}

                                <div
                                    className={`registrationPackages ${
                                        fieldErrors.packageId
                                            ? "is-invalid"
                                            : ""
                                    }`}
                                >
                                    {packagesQuery.data?.map(
                                        (item) => {
                                            const soldOut = isSoldOutPublicPackage(item.slug);

                                            return (
                                            <button
                                                type="button"
                                                key={
                                                    item.id
                                                }
                                                className={[
                                                    form.packageId === item.id
                                                        ? "is-selected"
                                                        : "",
                                                    soldOut
                                                        ? "is-sold-out"
                                                        : "",
                                                ].filter(Boolean).join(" ")}
                                                style={
                                                    {
                                                        "--package-color":
                                                            item.color,
                                                    } as React.CSSProperties
                                                }
                                                onClick={() => {
                                                    if (soldOut) return;
                                                    setAcademicNotice(null);
                                                    selectPackage(item.id);
                                                }}
                                                disabled={soldOut}
                                                aria-pressed={
                                                    form.packageId ===
                                                    item.id
                                                }
                                            >
                                                <span className="registrationPackages__icon">
                                                    <HiOutlineCube />
                                                </span>

                                                <span>
                                                    <b>
                                                        {
                                                            item.name
                                                        }
                                                    </b>

                                                    <small>
                                                        {
                                                            publicPackageDescription(
                                                                item.slug,
                                                                item.description,
                                                            )
                                                        }
                                                    </small>
                                                </span>

                                                <strong>
                                                    {soldOut
                                                        ? "AGOTADO"
                                                        : publicPackagePrice(
                                                            item.slug,
                                                            item.price,
                                                        ).toLocaleString(
                                                            "es-MX",
                                                            {
                                                                style: "currency",
                                                                currency: item.currency,
                                                                maximumFractionDigits: 0,
                                                            }
                                                        )}
                                                </strong>

                                                <i>
                                                    <HiCheck />
                                                </i>
                                            </button>
                                            );
                                        }
                                    )}
                                </div>

                                {fieldErrors.packageId && (
                                    <p className="registrationFieldError registrationFieldError--block">
                                        <HiExclamationCircle />

                                        {
                                            fieldErrors.packageId
                                        }
                                    </p>
                                )}
                            </div>
                        )}

                        {/* =============================================
                            PASO 2
                        ============================================= */}

                        {step === 2 && (
                            <div className="registrationStepPanel">
                                <div className="registrationHeading">
                                    <span>
                                        02
                                    </span>

                                    <div>
                                        <h2>
                                            Datos
                                            personales
                                        </h2>

                                        <p>
                                            Usaremos
                                            estos datos
                                            para
                                            identificar
                                            tu
                                            solicitud.
                                        </p>
                                    </div>
                                </div>

                                <div className="registrationRequiredNotice">
                                    <span className="registrationRequired">
                                        *
                                    </span>

                                    Campos
                                    obligatorios
                                </div>

                                <div className="registrationFormGrid">

                                    {/* Nombre */}

                                    <label
                                        className={
                                            fieldErrors.firstName
                                                ? "is-invalid"
                                                : ""
                                        }
                                    >
                                        <span className="registrationFieldLabel">
                                            Nombre(s)

                                            <b className="registrationRequired">
                                                *
                                            </b>
                                        </span>

                                        <input
                                            value={
                                                form.firstName
                                            }
                                            onChange={(
                                                event
                                            ) =>
                                                set(
                                                    "firstName",
                                                    event
                                                        .target
                                                        .value
                                                )
                                            }
                                            autoComplete="given-name"
                                            aria-invalid={
                                                Boolean(
                                                    fieldErrors.firstName
                                                )
                                            }
                                        />

                                        {fieldErrors.firstName && (
                                            <small className="registrationFieldError">
                                                <HiExclamationCircle />

                                                {
                                                    fieldErrors.firstName
                                                }
                                            </small>
                                        )}
                                    </label>

                                    {/* Primer apellido */}

                                    <label
                                        className={
                                            fieldErrors.lastName
                                                ? "is-invalid"
                                                : ""
                                        }
                                    >
                                        <span className="registrationFieldLabel">
                                            Primer
                                            apellido

                                            <b className="registrationRequired">
                                                *
                                            </b>
                                        </span>

                                        <input
                                            value={
                                                form.lastName
                                            }
                                            onChange={(
                                                event
                                            ) =>
                                                set(
                                                    "lastName",
                                                    event
                                                        .target
                                                        .value
                                                )
                                            }
                                            autoComplete="family-name"
                                            aria-invalid={
                                                Boolean(
                                                    fieldErrors.lastName
                                                )
                                            }
                                        />

                                        {fieldErrors.lastName && (
                                            <small className="registrationFieldError">
                                                <HiExclamationCircle />

                                                {
                                                    fieldErrors.lastName
                                                }
                                            </small>
                                        )}
                                    </label>

                                    {/* Segundo apellido */}

                                    <label>
                                        <span className="registrationFieldLabel">
                                            Segundo
                                            apellido

                                            <small className="registrationOptional">
                                                Opcional
                                            </small>
                                        </span>

                                        <input
                                            value={
                                                form.secondLastName
                                            }
                                            onChange={(
                                                event
                                            ) =>
                                                set(
                                                    "secondLastName",
                                                    event
                                                        .target
                                                        .value
                                                )
                                            }
                                            autoComplete="additional-name"
                                        />
                                    </label>

                                    {/* Correo */}

                                    <label
                                        className={
                                            fieldErrors.email
                                                ? "is-invalid"
                                                : ""
                                        }
                                    >
                                        <span className="registrationFieldLabel">
                                            <HiOutlineMail />

                                            Correo

                                            <b className="registrationRequired">
                                                *
                                            </b>
                                        </span>

                                        <input
                                            type="email"
                                            value={
                                                form.email
                                            }
                                            onChange={(
                                                event
                                            ) =>
                                                set(
                                                    "email",
                                                    event
                                                        .target
                                                        .value
                                                )
                                            }
                                            autoComplete="email"
                                            placeholder="correo@ejemplo.com"
                                            aria-invalid={
                                                Boolean(
                                                    fieldErrors.email
                                                )
                                            }
                                        />

                                        {fieldErrors.email && (
                                            <small className="registrationFieldError">
                                                <HiExclamationCircle />

                                                {
                                                    fieldErrors.email
                                                }
                                            </small>
                                        )}
                                    </label>

                                    {/* Teléfono */}

                                    <label
                                        className={`registrationFormGrid__wide ${
                                            fieldErrors.phone
                                                ? "is-invalid"
                                                : ""
                                        }`}
                                    >
                                        <span className="registrationFieldLabel">
                                            <HiOutlinePhone />

                                            Teléfono

                                            <b className="registrationRequired">
                                                *
                                            </b>
                                        </span>

                                        <div className="phoneInput">
                                            <select
                                                value={
                                                    form.countryIso
                                                }
                                                onChange={(
                                                    event
                                                ) =>
                                                    changeCountry(
                                                        event
                                                            .target
                                                            .value
                                                    )
                                                }
                                                aria-label="País y lada telefónica"
                                            >
                                                {COUNTRY_CODES.map(
                                                    (
                                                        country
                                                    ) => (
                                                        <option
                                                            key={
                                                                country.iso
                                                            }
                                                            value={
                                                                country.iso
                                                            }
                                                        >
                                                            {
                                                                country.flag
                                                            }{" "}
                                                            {
                                                                country.dialCode
                                                            }
                                                        </option>
                                                    )
                                                )}
                                            </select>

                                            <input
                                                inputMode="numeric"
                                                value={
                                                    form.phone
                                                }
                                                onChange={(
                                                    event
                                                ) =>
                                                    set(
                                                        "phone",
                                                        nationalDigits(
                                                            event
                                                                .target
                                                                .value,
                                                            selectedCountry.maxDigits
                                                        )
                                                    )
                                                }
                                                placeholder={
                                                    selectedCountry.iso ===
                                                    "MX"
                                                        ? "662 000 0000"
                                                        : "Número de teléfono"
                                                }
                                                autoComplete="tel-national"
                                                aria-invalid={
                                                    Boolean(
                                                        fieldErrors.phone
                                                    )
                                                }
                                            />
                                        </div>

                                        {fieldErrors.phone && (
                                            <small className="registrationFieldError">
                                                <HiExclamationCircle />

                                                {
                                                    fieldErrors.phone
                                                }
                                            </small>
                                        )}
                                    </label>

                                    {/* Honeypot */}

                                    <label
                                        className="registrationHoneypot"
                                        aria-hidden="true"
                                    >
                                        <span>
                                            Sitio web
                                        </span>

                                        <input
                                            tabIndex={
                                                -1
                                            }
                                            autoComplete="off"
                                            value={
                                                form.website
                                            }
                                            onChange={(
                                                event
                                            ) =>
                                                set(
                                                    "website",
                                                    event
                                                        .target
                                                        .value
                                                )
                                            }
                                        />
                                    </label>
                                </div>
                            </div>
                        )}

                        {/* =============================================
                            PASO 3
                        ============================================= */}

                        {step === 3 && (
                            <div className="registrationStepPanel">
                                <div className="registrationHeading">
                                    <span>
                                        03
                                    </span>

                                    <div>
                                        <h2>
                                            Información
                                            académica
                                        </h2>

                                        <p>
                                            Solo
                                            mostraremos
                                            los campos
                                            que
                                            correspondan
                                            a tu caso.
                                        </p>
                                    </div>
                                </div>

                                <div className="registrationRequiredNotice">
                                    <span className="registrationRequired">
                                        *
                                    </span>

                                    Campos
                                    obligatorios
                                </div>

                                {/* ¿Estudiante? */}

                                <fieldset
                                    disabled={highSchoolPackage}
                                    className={`registrationChoice ${
                                        fieldErrors.isStudent
                                            ? "is-invalid"
                                            : ""
                                    }`}
                                >
                                    <legend>
                                        ¿Actualmente
                                        eres
                                        estudiante?

                                        <b className="registrationRequired">
                                            *
                                        </b>
                                    </legend>

                                    <div>
                                        <button
                                            type="button"
                                            className={
                                                form.isStudent ===
                                                true
                                                    ? "is-selected"
                                                    : ""
                                            }
                                            onClick={() => {
                                                set(
                                                    "isStudent",
                                                    true
                                                );

                                                if (
                                                    form.academicLevel ===
                                                    "NOT_APPLICABLE"
                                                ) {
                                                    set(
                                                        "academicLevel",
                                                        "UNIVERSITY"
                                                    );
                                                }
                                            }}
                                        >
                                            Sí
                                        </button>

                                        <button
                                            type="button"
                                            className={
                                                form.isStudent ===
                                                false
                                                    ? "is-selected"
                                                    : ""
                                            }
                                            onClick={() => {
                                                set(
                                                    "isStudent",
                                                    false
                                                );

                                                set(
                                                    "academicLevel",
                                                    "NOT_APPLICABLE"
                                                );

                                                set(
                                                    "isITHStudent",
                                                    false
                                                );
                                            }}
                                        >
                                            No
                                        </button>
                                    </div>

                                    {fieldErrors.isStudent && (
                                        <small className="registrationFieldError">
                                            <HiExclamationCircle />

                                            {
                                                fieldErrors.isStudent
                                            }
                                        </small>
                                    )}
                                </fieldset>

                                {form.isStudent && (
                                    <>
                                        {/* Nivel académico */}

                                        <fieldset
                                            className={`registrationChoice ${
                                                fieldErrors.academicLevel
                                                    ? "is-invalid"
                                                    : ""
                                            }`}
                                        >
                                            <legend>
                                                Nivel
                                                académico

                                                <b className="registrationRequired">
                                                    *
                                                </b>
                                            </legend>

                                            <div>
                                                <button
                                                    type="button"
                                                    className={
                                                        form.academicLevel ===
                                                        "HIGH_SCHOOL"
                                                            ? "is-selected"
                                                            : ""
                                                    }
                                                    aria-pressed={form.academicLevel === "HIGH_SCHOOL"}
                                                    onClick={() => selectAcademicLevel("HIGH_SCHOOL")}
                                                >
                                                    Preparatoria
                                                </button>

                                                <button
                                                    type="button"
                                                    className={
                                                        form.academicLevel ===
                                                        "UNIVERSITY"
                                                            ? "is-selected"
                                                            : ""
                                                    }
                                                    aria-pressed={form.academicLevel === "UNIVERSITY"}
                                                    onClick={() => selectAcademicLevel("UNIVERSITY")}
                                                >
                                                    Universidad
                                                </button>
                                            </div>

                                            {fieldErrors.academicLevel && (
                                                <small className="registrationFieldError">
                                                    <HiExclamationCircle />

                                                    {
                                                        fieldErrors.academicLevel
                                                    }
                                                </small>
                                            )}
                                        </fieldset>

                                        {academicNotice && (
                                            <p className="registrationAcademicNotice" role="status">
                                                <HiExclamationCircle aria-hidden="true" />
                                                {academicNotice}
                                            </p>
                                        )}

                                        {/* ¿ITH? */}

                                        {form.academicLevel ===
                                            "UNIVERSITY" && (
                                            <fieldset className="registrationChoice">
                                                <legend>
                                                    ¿Perteneces
                                                    al ITH?
                                                </legend>

                                                <div>
                                                    <button
                                                        type="button"
                                                        className={
                                                            form.isITHStudent
                                                                ? "is-selected"
                                                                : ""
                                                        }
                                                        onClick={() =>
                                                            set(
                                                                "isITHStudent",
                                                                true
                                                            )
                                                        }
                                                    >
                                                        Sí,
                                                        ITH
                                                    </button>

                                                    <button
                                                        type="button"
                                                        className={
                                                            !form.isITHStudent
                                                                ? "is-selected"
                                                                : ""
                                                        }
                                                        onClick={() =>
                                                            set(
                                                                "isITHStudent",
                                                                false
                                                            )
                                                        }
                                                    >
                                                        Otra
                                                        institución
                                                    </button>
                                                </div>
                                            </fieldset>
                                        )}

                                        {/* Datos ITH */}

                                        {form.isITHStudent ? (
                                            <div className="registrationFormGrid">
                                                <label
                                                    className={
                                                        fieldErrors.controlNumber
                                                            ? "is-invalid"
                                                            : ""
                                                    }
                                                >
                                                    <span className="registrationFieldLabel">
                                                        Número
                                                        de
                                                        control

                                                        <b className="registrationRequired">
                                                            *
                                                        </b>
                                                    </span>

                                                    <input
                                                        value={
                                                            form.controlNumber
                                                        }
                                                        onChange={(
                                                            event
                                                        ) =>
                                                            set(
                                                                "controlNumber",
                                                                event
                                                                    .target
                                                                    .value
                                                            )
                                                        }
                                                        aria-invalid={
                                                            Boolean(
                                                                fieldErrors.controlNumber
                                                            )
                                                        }
                                                    />

                                                    {fieldErrors.controlNumber && (
                                                        <small className="registrationFieldError">
                                                            <HiExclamationCircle />

                                                            {
                                                                fieldErrors.controlNumber
                                                            }
                                                        </small>
                                                    )}
                                                </label>

                                                <label>
                                                    <span className="registrationFieldLabel">
                                                        Semestre
                                                    </span>

                                                    <select
                                                        value={
                                                            form.semester
                                                        }
                                                        onChange={(
                                                            event
                                                        ) =>
                                                            set(
                                                                "semester",
                                                                event
                                                                    .target
                                                                    .value
                                                            )
                                                        }
                                                    >
                                                        {AVAILABLE_SEMESTERS.map(
                                                            (
                                                                semester
                                                            ) => (
                                                                <option
                                                                    key={
                                                                        semester
                                                                    }
                                                                    value={
                                                                        semester
                                                                    }
                                                                >
                                                                    {
                                                                        semester
                                                                    }
                                                                    .º
                                                                </option>
                                                            )
                                                        )}
                                                    </select>
                                                </label>

                                                <label
                                                    className={`registrationFormGrid__wide ${
                                                        fieldErrors.career
                                                            ? "is-invalid"
                                                            : ""
                                                    }`}
                                                >
                                                    <span className="registrationFieldLabel">
                                                        Carrera

                                                        <b className="registrationRequired">
                                                            *
                                                        </b>
                                                    </span>

                                                    <select
                                                        value={
                                                            form.career
                                                        }
                                                        onChange={(
                                                            event
                                                        ) =>
                                                            set(
                                                                "career",
                                                                event
                                                                    .target
                                                                    .value
                                                            )
                                                        }
                                                    >
                                                        {CAREERS.map(
                                                            (
                                                                career
                                                            ) => (
                                                                <option
                                                                    key={
                                                                        career.value
                                                                    }
                                                                    value={
                                                                        career.value
                                                                    }
                                                                >
                                                                    {
                                                                        career.label
                                                                    }
                                                                </option>
                                                            )
                                                        )}
                                                    </select>

                                                    {fieldErrors.career && (
                                                        <small className="registrationFieldError">
                                                            <HiExclamationCircle />

                                                            {
                                                                fieldErrors.career
                                                            }
                                                        </small>
                                                    )}
                                                </label>
                                                <label className={`registrationFormGrid__wide ${fieldErrors.nss ? "is-invalid" : ""}`}>
                                                    <span className="registrationFieldLabel">NSS <b className="registrationRequired">*</b></span>
                                                    <input value={form.nss} required inputMode="numeric" maxLength={11} autoComplete="off"
                                                        onChange={(event) => set("nss", event.target.value.replace(/\D/g, "").slice(0, 11))}
                                                        aria-invalid={Boolean(fieldErrors.nss)} aria-describedby="registration-nss-help" />
                                                    <small id="registration-nss-help"><a className="institutionHelpLink" href={NSS_URL} target="_blank" rel="noopener noreferrer"><HiOutlineSearch aria-hidden="true" /> Consulta tu NSS</a></small>
                                                    {fieldErrors.nss && <small className="registrationFieldError"><HiExclamationCircle />{fieldErrors.nss}</small>}
                                                </label>
                                            </div>
                                        ) : (
                                            <div className="registrationFormGrid">
                                                <label
                                                    className={`registrationFormGrid__wide ${
                                                        fieldErrors.institutionName
                                                            ? "is-invalid"
                                                            : ""
                                                    }`}
                                                >
                                                    <span className="registrationFieldLabel">
                                                        Institución
                                                        de
                                                        procedencia

                                                        <b className="registrationRequired">
                                                            *
                                                        </b>
                                                    </span>

                                                    <InstitutionInput
                                                        value={form.institutionName}
                                                        onChange={(value) => set("institutionName", value)}
                                                        university={form.academicLevel === "UNIVERSITY"}
                                                        invalid={Boolean(fieldErrors.institutionName)}
                                                    />

                                                    {fieldErrors.institutionName && (
                                                        <small className="registrationFieldError">
                                                            <HiExclamationCircle />

                                                            {
                                                                fieldErrors.institutionName
                                                            }
                                                        </small>
                                                    )}
                                                </label>
                                            </div>
                                        )}
                                    </>
                                )}
                            </div>
                        )}

                        {/* =============================================
                            PASO 4
                        ============================================= */}

                        {step === 4 && (
                            <div className="registrationStepPanel">
                                <div className="registrationHeading">
                                    <span>
                                        04
                                    </span>

                                    <div>
                                        <h2>
                                            Confirma tu
                                            solicitud
                                        </h2>

                                        <p>
                                            Revisa tus
                                            datos antes
                                            de enviar el
                                            registro.
                                        </p>
                                    </div>
                                </div>

                                <dl className="registrationSummary">
                                    <div>
                                        <dt>
                                            Nombre
                                        </dt>

                                        <dd>
                                            {
                                                fullName
                                            }
                                        </dd>
                                    </div>

                                    <div>
                                        <dt>
                                            Paquete
                                        </dt>

                                        <dd>
                                            {
                                                selectedPackage?.name
                                            }
                                        </dd>
                                    </div>

                                    <div>
                                        <dt>
                                            Importe
                                        </dt>

                                        <dd>
                                            {selectedPackage?.price.toLocaleString(
                                                "es-MX",
                                                {
                                                    style: "currency",
                                                    currency:
                                                        "MXN",
                                                }
                                            )}
                                        </dd>
                                    </div>

                                    <div>
                                        <dt>
                                            Teléfono
                                        </dt>

                                        <dd>
                                            {
                                                selectedCountry.flag
                                            }{" "}
                                            {
                                                selectedCountry.dialCode
                                            }{" "}
                                            {
                                                form.phone
                                            }
                                        </dd>
                                    </div>

                                    <div className="registrationSummary__wide">
                                        <dt>
                                            Información
                                            académica
                                        </dt>

                                        <dd>
                                            {
                                                academicLabel
                                            }
                                        </dd>
                                    </div>
                                </dl>

                                <div
                                    className={`registrationConsents ${
                                        fieldErrors.privacyConsent
                                            ? "is-invalid"
                                            : ""
                                    }`}
                                >
                                    <label>
                                        <input
                                            type="checkbox"
                                            checked={
                                                form.privacyConsent
                                            }
                                            onChange={(
                                                event
                                            ) =>
                                                set(
                                                    "privacyConsent",
                                                    event
                                                        .target
                                                        .checked
                                                )
                                            }
                                        />

                                        <span>
                                            Acepto
                                            el{" "}
                                            <Link
                                                to="/legal#privacidad"
                                                target="_blank"
                                            >
                                                aviso
                                                de
                                                privacidad
                                            </Link>

                                            <b className="registrationRequired">
                                                *
                                            </b>
                                            .
                                        </span>
                                    </label>

                                    {fieldErrors.privacyConsent && (
                                        <small className="registrationFieldError">
                                            <HiExclamationCircle />

                                            {
                                                fieldErrors.privacyConsent
                                            }
                                        </small>
                                    )}
                                </div>

                                <div className="registrationNotice">
                                    Después de enviar tus datos, acude al edificio L5 del ITH, de lunes a viernes de 11:00 a. m. a 3:00 p. m., para realizar tu pago y obtener tu recibo.
                                </div>
                            </div>
                        )}

                        {/* =============================================
                            GLOBAL ERROR
                        ============================================= */}

                        {error && (
                            <div
                                className="registrationError"
                                role="alert"
                            >
                                <HiExclamationCircle />

                                <span>
                                    {error}
                                </span>
                            </div>
                        )}

                        {/* =============================================
                            ACTIONS
                        ============================================= */}

                        <div className="registrationActions">
                            <button
                                type="button"
                                className="registrationButton registrationButton--ghost"
                                onClick={
                                    previous
                                }
                                disabled={
                                    step ===
                                        1 ||
                                    submitting
                                }
                            >
                                <HiArrowLeft />

                                Anterior
                            </button>

                            {step < 4 ? (
                                <button
                                    type="button"
                                    className="registrationButton"
                                    onClick={
                                        next
                                    }
                                >
                                    Continuar

                                    <HiArrowRight />
                                </button>
                            ) : (
                                <button
                                    type="button"
                                    className="registrationButton"
                                    onClick={
                                        submit
                                    }
                                    disabled={
                                        submitting
                                    }
                                >
                                    {submitting
                                        ? "Enviando…"
                                        : "Enviar solicitud"}

                                    {!submitting && (
                                        <HiCheck />
                                    )}
                                </button>
                            )}
                        </div>
                    </section>
                </div>
            </main>
        </>
    );
}
