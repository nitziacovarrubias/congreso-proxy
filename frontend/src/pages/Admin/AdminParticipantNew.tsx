import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import {
    HiCheck,
    HiOutlineAcademicCap,
    HiOutlineCash,
    HiOutlineDocumentText,
    HiOutlineIdentification,
    HiOutlineMail,
    HiOutlinePhone,
    HiOutlineReceiptTax,
    HiOutlineSearch,
    HiOutlineUser,
} from "react-icons/hi";

import { api, ApiError } from "../../lib/apiClient";
import { AVAILABLE_SEMESTERS, CAREERS } from "../../lib/careers";
import {
    COUNTRY_CODES,
    countryByIso,
    nationalDigits,
} from "../../lib/countryCodes";
import type { AcademicLevel } from "../../lib/types";

import InstitutionInput from "../../components/InstitutionInput";
import { NSS_URL, SHIRT_SIZES } from "../../lib/institutions";
import { isHighSchoolPackage } from "../../lib/packages";

import "./AdminParticipantNew.css";

export default function AdminParticipantNew() {
    const navigate = useNavigate();

    const packages = useQuery({
        queryKey: ["public-packages"],
        queryFn: api.public.packages,
    });

    const [form, setForm] = useState({
        packageId: "",
        firstName: "",
        lastName: "",
        secondLastName: "",
        email: "",
        countryIso: "MX",
        phone: "",
        isStudent: true,
        academicLevel: "UNIVERSITY" as AcademicLevel,
        isITHStudent: true,
        controlNumber: "",
        institutionName: "",
        nss: "",
        shirtSize: "",
        career: CAREERS[0].value as string,
        semester: String(AVAILABLE_SEMESTERS[0]),
        notes: "",
    });

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [possibleDuplicate, setPossibleDuplicate] = useState(false);

    useEffect(() => {
        const defaultPackage = packages.data?.find((pkg) => !isHighSchoolPackage(pkg.slug));
        if (!form.packageId && defaultPackage) {
            setForm((current) => ({ ...current, packageId: defaultPackage.id }));
        }
    }, [packages.data, form.packageId]);

    const selectedPackage = useMemo(
        () =>
            packages.data?.find((item) => item.id === form.packageId) ??
            null,
        [packages.data, form.packageId],
    );

    const highSchoolPackage = isHighSchoolPackage(selectedPackage?.slug);
    const selectedCountry = countryByIso(form.countryIso);

    const canSubmit =
        !loading &&
        Boolean(form.packageId) &&
        Boolean(form.firstName.trim()) &&
        Boolean(form.lastName.trim()) &&
        Boolean(form.phone);

    const update = <K extends keyof typeof form>(
        key: K,
        value: (typeof form)[K],
    ) => {
        setError(null);
        setPossibleDuplicate(false);

        setForm((current) => {
            const next = { ...current, [key]: value };
            if (key === "packageId") {
                const pkg = packages.data?.find((item) => item.id === value);
                if (isHighSchoolPackage(pkg?.slug)) {
                    return { ...next, isStudent: true, academicLevel: "HIGH_SCHOOL", isITHStudent: false,
                        institutionName: current.academicLevel === "HIGH_SCHOOL" ? current.institutionName : "" };
                }
                if (current.academicLevel === "HIGH_SCHOOL") {
                    return { ...next, academicLevel: "UNIVERSITY", institutionName: "" };
                }
            }
            return next;
        });
    };

    const changeCountry = (iso: string) => {
        const country = countryByIso(iso);

        setError(null);
        setPossibleDuplicate(false);

        setForm((current) => ({
            ...current,
            countryIso: iso,
            phone: nationalDigits(current.phone, country.maxDigits),
        }));
    };

    const validate = () => {
        if (!form.packageId) return "Selecciona un paquete.";

        if (form.firstName.trim().length < 2) {
            return "Escribe el nombre del participante.";
        }

        if (form.lastName.trim().length < 2) {
            return "Escribe el primer apellido.";
        }

        if (form.email && !/^\S+@\S+\.\S+$/.test(form.email)) {
            return "Escribe un correo válido.";
        }

        if (
            form.phone.length < selectedCountry.minDigits ||
            form.phone.length > selectedCountry.maxDigits
        ) {
            const digits =
                selectedCountry.minDigits === selectedCountry.maxDigits
                    ? selectedCountry.minDigits
                    : `${selectedCountry.minDigits} a ${selectedCountry.maxDigits}`;

            return `El teléfono debe contener ${digits} dígitos.`;
        }

        if (
            form.isStudent &&
            form.isITHStudent &&
            !form.controlNumber.trim()
        ) {
            return "Escribe el número de control.";
        }

        if (form.isStudent && form.isITHStudent && !form.career) {
            return "Selecciona una carrera.";
        }

        if (
            form.isStudent &&
            !form.isITHStudent &&
            !form.institutionName.trim()
        ) {
            return "Escribe la institución.";
        }

        if (form.isStudent && form.isITHStudent && form.nss && !/^\d{11}$/.test(form.nss)) {
            return "El NSS debe contener 11 dígitos.";
        }
        return null;
    };

    const submit = async (allowDuplicate = false) => {
        const validation = validate();

        if (validation) {
            setError(validation);
            return;
        }

        setLoading(true);
        setError(null);
        setPossibleDuplicate(false);

        try {
            await api.registrations.create(
                {
                    packageId: form.packageId,
                    firstName: form.firstName.trim(),
                    lastName: form.lastName.trim(),
                    secondLastName:
                        form.secondLastName.trim() || null,
                    email:
                        form.email.trim().toLowerCase() || null,
                    phone: `${selectedCountry.dialCode}${form.phone}`,
                    isStudent: form.isStudent,
                    academicLevel: form.isStudent
                        ? form.academicLevel
                        : "NOT_APPLICABLE",
                    isITHStudent:
                        form.isStudent &&
                        form.academicLevel === "UNIVERSITY" &&
                        form.isITHStudent,
                    controlNumber:
                        form.isStudent && form.isITHStudent
                            ? form.controlNumber.trim()
                            : null,
                    institutionName:
                        form.isStudent && !form.isITHStudent
                            ? form.institutionName.trim()
                            : null,
                    career:
                        form.isStudent && form.isITHStudent
                            ? form.career
                            : null,
                    semester:
                        form.isStudent && form.isITHStudent
                            ? Number(form.semester)
                            : null,
                    nss: form.isStudent && form.isITHStudent ? form.nss || null : null,
                    shirtSize: form.shirtSize || null,
                    notes: form.notes.trim() || null,
                },
                allowDuplicate,
            );

            navigate("/admin/participants", {
                replace: true,
                state: {
                    toast: "Participante registrado correctamente.",
                },
            });
        } catch (reason) {
            if (
                reason instanceof ApiError &&
                reason.code === "POSSIBLE_DUPLICATE"
            ) {
                setPossibleDuplicate(true);
            }

            setError(
                reason instanceof ApiError
                    ? reason.message
                    : "No fue posible crear el participante.",
            );
        } finally {
            setLoading(false);
        }
    };

    const setStudentStatus = (isStudent: boolean) => {
        setError(null);
        setPossibleDuplicate(false);

        setForm((current) => ({
            ...current,
            isStudent,
            academicLevel: isStudent
                ? current.academicLevel === "NOT_APPLICABLE"
                    ? "UNIVERSITY"
                    : current.academicLevel
                : "NOT_APPLICABLE",
            isITHStudent: isStudent
                ? current.isITHStudent
                : false,
        }));
    };

    const setAcademicLevel = (academicLevel: AcademicLevel) => {
        setError(null);
        setPossibleDuplicate(false);

        setForm((current) => ({
            ...current,
            academicLevel,
            isITHStudent:
                academicLevel === "UNIVERSITY"
                    ? current.isITHStudent
                    : false,
        }));
    };

    return (
        <div className="adminPage adminParticipantNew">
            <div className="participantNewLayout">
                <main className="participantNewMain">
                    <header className="participantNewIntro">
                        <span className="participantNewIntro__eyebrow">
                            Nuevo registro
                        </span>

                        <h2>Datos del participante</h2>

                        <p>
                            Ingresa la información necesaria para crear
                            el registro.
                        </p>
                    </header>

                    {(error || possibleDuplicate) && (
                        <div
                            className="participantFormMessages"
                            aria-live="polite"
                        >
                            {error && (
                                <div className="participantFormAlert participantFormAlert--error">
                                    <strong>Revisa el registro</strong>
                                    <span>{error}</span>
                                </div>
                            )}

                            {possibleDuplicate && (
                                <div className="participantFormAlert participantFormAlert--warning">
                                    <strong>Posible duplicado</strong>
                                    <span>
                                        Verifica los datos antes de continuar.
                                    </span>
                                </div>
                            )}
                        </div>
                    )}

                    <section className="participantNewSection participantNewSection--personal">
                        <header className="participantNewSection__header">
                            <div className="participantNewSection__icon">
                                <HiOutlineUser />
                            </div>

                            <div>
                                <h3>Información personal</h3>
                                <p>Datos básicos y contacto.</p>
                            </div>
                        </header>

                        <div className="participantNewGrid">
                            <label className="participantField">
                                <span>
                                    Nombre(s)
                                    <b>*</b>
                                </span>

                                <div className="participantInputWrap">
                                    <HiOutlineUser />

                                    <input
                                        className="participantInput"
                                        value={form.firstName}
                                        onChange={(event) =>
                                            update(
                                                "firstName",
                                                event.target.value,
                                            )
                                        }
                                        placeholder="Nombre"
                                        autoComplete="given-name"
                                    />
                                </div>
                            </label>

                            <label className="participantField">
                                <span>
                                    Primer apellido
                                    <b>*</b>
                                </span>

                                <div className="participantInputWrap">
                                    <HiOutlineIdentification />

                                    <input
                                        className="participantInput"
                                        value={form.lastName}
                                        onChange={(event) =>
                                            update(
                                                "lastName",
                                                event.target.value,
                                            )
                                        }
                                        placeholder="Apellido"
                                        autoComplete="family-name"
                                    />
                                </div>
                            </label>

                            <label className="participantField">
                                <span>Segundo apellido</span>

                                <div className="participantInputWrap">
                                    <HiOutlineIdentification />

                                    <input
                                        className="participantInput"
                                        value={form.secondLastName}
                                        onChange={(event) =>
                                            update(
                                                "secondLastName",
                                                event.target.value,
                                            )
                                        }
                                        placeholder="Apellido"
                                    />
                                </div>
                            </label>

                            <label className="participantField">
                                <span>Correo electrónico</span>

                                <div className="participantInputWrap">
                                    <HiOutlineMail />

                                    <input
                                        className="participantInput"
                                        type="email"
                                        value={form.email}
                                        onChange={(event) =>
                                            update(
                                                "email",
                                                event.target.value,
                                            )
                                        }
                                        placeholder="correo@ejemplo.com"
                                        autoComplete="email"
                                    />
                                </div>
                            </label>

                            <label className="participantField">
                                <span>
                                    Teléfono
                                    <b>*</b>
                                </span>

                                <div className="participantPhoneInput">
                                    <div className="participantPhoneInput__country">
                                        <HiOutlinePhone />

                                        <select
                                            value={form.countryIso}
                                            onChange={(event) =>
                                                changeCountry(
                                                    event.target.value,
                                                )
                                            }
                                            aria-label="País y lada"
                                        >
                                            {COUNTRY_CODES.map(
                                                (country) => (
                                                    <option
                                                        key={country.iso}
                                                        value={country.iso}
                                                    >
                                                        {country.flag}{" "}
                                                        {country.dialCode} ·{" "}
                                                        {country.name}
                                                    </option>
                                                ),
                                            )}
                                        </select>
                                    </div>

                                    <input
                                        value={form.phone}
                                        onChange={(event) =>
                                            update(
                                                "phone",
                                                nationalDigits(
                                                    event.target.value,
                                                    selectedCountry.maxDigits,
                                                ),
                                            )
                                        }
                                        inputMode="numeric"
                                        autoComplete="tel"
                                        placeholder="Número de teléfono"
                                    />
                                </div>
                            </label>
                            <label className="participantField">
                                <span>Talla de camiseta <small>Opcional</small></span>
                                <select className="participantSelect" value={form.shirtSize} onChange={(event) => update("shirtSize", event.target.value)}>
                                    <option value="">Sin especificar</option>
                                    {SHIRT_SIZES.map((size) => <option key={size} value={size}>{size}</option>)}
                                </select>
                            </label>
                        </div>
                    </section>

                    <section className="participantNewSection participantNewSection--academic">
                        <header className="participantNewSection__header">
                            <div className="participantNewSection__icon">
                                <HiOutlineAcademicCap />
                            </div>

                            <div>
                                <h3>Información académica</h3>
                                <p>Datos escolares del participante.</p>
                            </div>
                        </header>

                        <div className="participantNewGrid">
                            <div className="participantField">
                                <span>¿Es estudiante?</span>

                                <div
                                    className="participantSegmented"
                                    role="group"
                                    aria-label="¿Es estudiante?"
                                >
                                    <button
                                        type="button"
                                        className={
                                            form.isStudent
                                                ? "is-selected"
                                                : ""
                                        }
                                        aria-pressed={form.isStudent}
                                        onClick={() =>
                                            setStudentStatus(true)
                                        }
                                    >
                                        Sí
                                    </button>

                                    <button
                                        type="button"
                                        className={
                                            !form.isStudent
                                                ? "is-selected"
                                                : ""
                                        }
                                        aria-pressed={!form.isStudent}
                                        disabled={highSchoolPackage}
                                        onClick={() =>
                                            setStudentStatus(false)
                                        }
                                    >
                                        No
                                    </button>
                                </div>
                            </div>

                            {form.isStudent && (
                                <label className="participantField">
                                    <span>Nivel</span>

                                    <select
                                        className="participantSelect"
                                        value={form.academicLevel}
                                        disabled={highSchoolPackage}
                                        onChange={(event) =>
                                            setAcademicLevel(
                                                event.target
                                                    .value as AcademicLevel,
                                            )
                                        }
                                    >
                                        <option value="HIGH_SCHOOL" disabled={!highSchoolPackage}>
                                            Preparatoria
                                        </option>
                                        <option value="UNIVERSITY">
                                            Universidad
                                        </option>
                                    </select>
                                </label>
                            )}

                            {form.isStudent &&
                                form.academicLevel === "UNIVERSITY" && (
                                    <div className="participantField">
                                        <span>¿Pertenece al ITH?</span>

                                        <div
                                            className="participantSegmented"
                                            role="group"
                                            aria-label="¿Pertenece al ITH?"
                                        >
                                            <button
                                                type="button"
                                                className={
                                                    form.isITHStudent
                                                        ? "is-selected"
                                                        : ""
                                                }
                                                aria-pressed={
                                                    form.isITHStudent
                                                }
                                                onClick={() =>
                                                    update(
                                                        "isITHStudent",
                                                        true,
                                                    )
                                                }
                                            >
                                                Sí
                                            </button>

                                            <button
                                                type="button"
                                                className={
                                                    !form.isITHStudent
                                                        ? "is-selected"
                                                        : ""
                                                }
                                                aria-pressed={
                                                    !form.isITHStudent
                                                }
                                                onClick={() =>
                                                    update(
                                                        "isITHStudent",
                                                        false,
                                                    )
                                                }
                                            >
                                                No
                                            </button>
                                        </div>
                                    </div>
                                )}

                            {form.isStudent && form.isITHStudent ? (
                                <>
                                    <label className="participantField">
                                        <span>
                                            Número de control
                                            <b>*</b>
                                        </span>

                                        <input
                                            className="participantInput participantInput--plain"
                                            value={form.controlNumber}
                                            onChange={(event) =>
                                                update(
                                                    "controlNumber",
                                                    event.target.value,
                                                )
                                            }
                                            placeholder="C00000000"
                                            autoComplete="off"
                                        />
                                    </label>

                                    <label className="participantField">
                                        <span>
                                            Semestre
                                            <b>*</b>
                                        </span>

                                        <select
                                            className="participantSelect"
                                            value={form.semester}
                                            onChange={(event) =>
                                                update(
                                                    "semester",
                                                    event.target.value,
                                                )
                                            }
                                        >
                                            {AVAILABLE_SEMESTERS.map(
                                                (semester) => (
                                                    <option
                                                        key={semester}
                                                        value={semester}
                                                    >
                                                        {semester}.º
                                                    </option>
                                                ),
                                            )}
                                        </select>
                                    </label>

                                    <label className="participantField participantField--wide">
                                        <span>
                                            Carrera
                                            <b>*</b>
                                        </span>

                                        <select
                                            className="participantSelect"
                                            value={form.career}
                                            onChange={(event) =>
                                                update(
                                                    "career",
                                                    event.target.value,
                                                )
                                            }
                                        >
                                            {CAREERS.map((career) => (
                                                <option
                                                    key={career.value}
                                                    value={career.value}
                                                >
                                                    {career.label}
                                                </option>
                                            ))}
                                        </select>
                                    </label>
                                    <label className="participantField participantField--wide">
                                        <span>NSS <small>Opcional</small></span>
                                        <input className="participantInput participantInput--plain" value={form.nss} inputMode="numeric" maxLength={11}
                                            onChange={(event) => update("nss", event.target.value.replace(/\D/g, "").slice(0, 11))} />
                                        <small><a className="institutionHelpLink" href={NSS_URL} target="_blank" rel="noopener noreferrer"><HiOutlineSearch aria-hidden="true" /> Consulta tu NSS</a></small>
                                    </label>
                                </>
                            ) : (
                                form.isStudent && (
                                    <label className="participantField participantField--wide">
                                        <span>
                                            Institución
                                            <b>*</b>
                                        </span>

                                        <InstitutionInput value={form.institutionName} onChange={(value) => update("institutionName", value)}
                                            university={form.academicLevel === "UNIVERSITY"}
                                            selectClassName="participantSelect" inputClassName="participantInput participantInput--plain" />
                                    </label>
                                )
                            )}
                        </div>
                    </section>

                    <section className="participantNewSection participantNewSection--notes">
                        <header className="participantNewSection__header">
                            <div className="participantNewSection__icon">
                                <HiOutlineDocumentText />
                            </div>

                            <div>
                                <h3>Notas</h3>
                                <p>Opcional.</p>
                            </div>
                        </header>

                        <label className="participantField">
                            <textarea
                                className="participantTextarea"
                                value={form.notes}
                                onChange={(event) =>
                                    update("notes", event.target.value)
                                }
                                placeholder="Agregar una nota…"
                            />
                        </label>
                    </section>
                </main>

                <aside className="participantNewAside">
                    <section className="participantSideCard">
                        <header className="participantSideCard__header">
                            <div>
                                <span>Registro</span>
                                <h3>Paquete</h3>
                            </div>

                            <div className="participantSideCard__icon">
                                <HiOutlineReceiptTax />
                            </div>
                        </header>

                        <label className="participantField">
                            <span>Paquete seleccionado</span>

                            <select
                                className="participantSelect"
                                value={form.packageId}
                                onChange={(event) =>
                                    update(
                                        "packageId",
                                        event.target.value,
                                    )
                                }
                                disabled={
                                    packages.isLoading ||
                                    packages.isError
                                }
                            >
                                {packages.isLoading && (
                                    <option value="">
                                        Cargando…
                                    </option>
                                )}

                                {packages.isError && (
                                    <option value="">
                                        No disponible
                                    </option>
                                )}

                                {packages.data?.map((item) => (
                                    <option
                                        key={item.id}
                                        value={item.id}
                                    >
                                        {item.name} · $
                                        {Number(
                                            item.price,
                                        ).toLocaleString("es-MX")}
                                    </option>
                                ))}
                            </select>
                        </label>

                        {selectedPackage && (
                            <div className="participantPackageSummary">
                                <div>
                                    <span>Paquete</span>
                                    <strong>
                                        {selectedPackage.name}
                                    </strong>
                                </div>

                                <div className="participantPackageSummary__price">
                                    <span>Precio</span>
                                    <strong>
                                        {Number(
                                            selectedPackage.price,
                                        ).toLocaleString("es-MX", {
                                            style: "currency",
                                            currency: "MXN",
                                        })}
                                    </strong>
                                </div>
                            </div>
                        )}
                    </section>

                    <section className="participantSideCard participantSideCard--payment">
                        <header className="participantSideCard__header">
                            <div>
                                <span>Pago</span>
                                <h3>Estado inicial</h3>
                            </div>

                            <div className="participantSideCard__icon">
                                <HiOutlineCash />
                            </div>
                        </header>

                        <div className="participantInitialStatus">
                            <span className="participantInitialStatus__badge">
                                NO PAGADO
                            </span>

                            <p>
                                El pago se registra después desde el
                                expediente.
                            </p>
                        </div>
                    </section>

                    <div className="participantNewActions">
                        <button
                            type="button"
                            className="participantSaveButton"
                            disabled={!canSubmit}
                            onClick={() => void submit(false)}
                        >
                            <HiCheck />
                            <span>
                                {loading ? "Guardando…" : "Guardar"}
                            </span>
                        </button>

                        {possibleDuplicate && (
                            <button
                                type="button"
                                className="participantDuplicateButton"
                                disabled={loading}
                                onClick={() => void submit(true)}
                            >
                                Crear de todas formas
                            </button>
                        )}

                        <button
                            type="button"
                            className="participantCancelButton"
                            disabled={loading}
                            onClick={() =>
                                navigate("/admin/participants")
                            }
                        >
                            Cancelar
                        </button>
                    </div>
                </aside>
            </div>
        </div>
    );
}
