import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import {
    HiCheck,
    HiOutlineAcademicCap,
    HiOutlineCash,
    HiOutlineCreditCard,
    HiOutlineDocumentText,
    HiOutlineIdentification,
    HiOutlineMail,
    HiOutlinePhone,
    HiOutlineReceiptTax,
    HiOutlineUser,
} from "react-icons/hi";

import { api, ApiError } from "../../lib/apiClient";
import type {
    AcademicLevel,
    PaymentMethod,
    PaymentStatus,
} from "../../lib/types";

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
        phone: "",

        isStudent: true,
        academicLevel: "UNIVERSITY" as AcademicLevel,
        isITHStudent: true,

        controlNumber: "",
        institutionName: "",
        career: "Ingeniería en Sistemas Computacionales",
        semester: "1",

        notes: "",

        paymentMethod: "BANK_TRANSFER" as PaymentMethod,
        paymentStatus: "CONFIRMED" as PaymentStatus,
        paymentAmount: "",
        paymentReference: "",
        paymentNotes: "",
    });

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [possibleDuplicate, setPossibleDuplicate] = useState(false);

    useEffect(() => {
        if (!form.packageId && packages.data?.[0]) {
            setForm((current) => ({
                ...current,
                packageId: packages.data![0]!.id,
                paymentAmount: String(packages.data![0]!.price),
            }));
        }
    }, [packages.data, form.packageId]);

    const selectedPackage = useMemo(
        () =>
            packages.data?.find(
                (item) => item.id === form.packageId
            ) ?? null,
        [packages.data, form.packageId]
    );

    const update = (
        key: string,
        value: string | boolean
    ) => {
        setForm((current) => ({
            ...current,
            [key]: value,
        }));
    };

    const choosePackage = (packageId: string) => {
        const selected = packages.data?.find(
            (item) => item.id === packageId
        );

        setForm((current) => ({
            ...current,
            packageId,
            paymentAmount: selected
                ? String(selected.price)
                : current.paymentAmount,
        }));
    };

    const submit = async (
        allowDuplicate = false
    ) => {
        setLoading(true);
        setError(null);
        setPossibleDuplicate(false);

        try {
            await api.registrations.create(
                {
                    packageId: form.packageId,

                    firstName:
                        form.firstName.trim(),

                    lastName:
                        form.lastName.trim(),

                    secondLastName:
                        form.secondLastName.trim() ||
                        null,

                    email:
                        form.email.trim() ||
                        null,

                    phone: form.phone,

                    isStudent: form.isStudent,

                    academicLevel:
                        form.isStudent
                            ? form.academicLevel
                            : "NOT_APPLICABLE",

                    isITHStudent:
                        form.isStudent &&
                        form.academicLevel ===
                            "UNIVERSITY" &&
                        form.isITHStudent,

                    controlNumber:
                        form.isITHStudent
                            ? form.controlNumber.trim()
                            : null,

                    institutionName:
                        form.isStudent &&
                        !form.isITHStudent
                            ? form.institutionName.trim()
                            : null,

                    career:
                        form.isITHStudent
                            ? form.career.trim()
                            : null,

                    semester:
                        form.isITHStudent
                            ? Number(form.semester)
                            : null,

                    notes:
                        form.notes.trim() ||
                        null,

                    payment:
                        Number(form.paymentAmount) >= 0
                            ? {
                                  amount: Number(
                                      form.paymentAmount
                                  ),

                                  currency: "MXN",

                                  method:
                                      form.paymentMethod,

                                  status:
                                      form.paymentStatus,

                                  reference:
                                      form.paymentReference.trim() ||
                                      null,

                                  notes:
                                      form.paymentNotes.trim() ||
                                      null,
                              }
                            : undefined,
                },
                allowDuplicate
            );

            navigate(
                "/admin/participants",
                {
                    replace: true,

                    state: {
                        toast:
                            "Participante registrado correctamente.",
                    },
                }
            );
        } catch (reason) {
            if (
                reason instanceof ApiError &&
                reason.code ===
                    "POSSIBLE_DUPLICATE"
            ) {
                setPossibleDuplicate(true);
            }

            setError(
                reason instanceof ApiError
                    ? reason.message
                    : "No se pudo crear el participante."
            );
        } finally {
            setLoading(false);
        }
    };

    const paymentStatusLabel =
        form.paymentStatus === "CONFIRMED"
            ? "Confirmado"
            : form.paymentStatus === "REPORTED"
              ? "Reportado"
              : "Pendiente";

    const paymentMethodLabel =
        form.paymentMethod === "BANK_TRANSFER"
            ? "Transferencia"
            : form.paymentMethod === "CASH"
              ? "Efectivo"
              : "Otro";

    return (
        <div className="adminPage adminParticipantNew">
            <div className="participantNewLayout">

                {/* ======================================
                    LEFT
                ====================================== */}

                <div className="participantNewMain">

                    <div className="participantNewIntro">
                        <span className="participantNewIntro__eyebrow">
                            NUEVO REGISTRO
                        </span>

                        <h2>
                            Datos del participante
                        </h2>

                        <p>
                            Completa únicamente la información
                            necesaria para generar el registro.
                        </p>
                    </div>


                    {/* PERSONAL */}

                    <section className="participantNewSection">

                        <header className="participantNewSection__header">
                            <div className="participantNewSection__icon">
                                <HiOutlineUser />
                            </div>

                            <div>
                                <h3>
                                    Información personal
                                </h3>

                                <p>
                                    Datos principales del participante.
                                </p>
                            </div>
                        </header>

                        <div className="participantNewGrid">

                            <label className="participantField">
                                <span>
                                    Nombre(s) *
                                </span>

                                <div className="participantInputWrap">
                                    <HiOutlineUser />

                                    <input
                                        className="participantInput"
                                        value={
                                            form.firstName
                                        }
                                        onChange={(
                                            event
                                        ) =>
                                            update(
                                                "firstName",
                                                event.target
                                                    .value
                                            )
                                        }
                                        placeholder="Nombre"
                                    />
                                </div>
                            </label>


                            <label className="participantField">
                                <span>
                                    Primer apellido *
                                </span>

                                <div className="participantInputWrap">
                                    <HiOutlineIdentification />

                                    <input
                                        className="participantInput"
                                        value={
                                            form.lastName
                                        }
                                        onChange={(
                                            event
                                        ) =>
                                            update(
                                                "lastName",
                                                event.target
                                                    .value
                                            )
                                        }
                                        placeholder="Apellido"
                                    />
                                </div>
                            </label>


                            <label className="participantField">
                                <span>
                                    Segundo apellido
                                </span>

                                <div className="participantInputWrap">
                                    <HiOutlineIdentification />

                                    <input
                                        className="participantInput"
                                        value={
                                            form.secondLastName
                                        }
                                        onChange={(
                                            event
                                        ) =>
                                            update(
                                                "secondLastName",
                                                event.target
                                                    .value
                                            )
                                        }
                                        placeholder="Apellido"
                                    />
                                </div>
                            </label>


                            <label className="participantField">
                                <span>
                                    Teléfono *
                                </span>

                                <div className="participantInputWrap">
                                    <HiOutlinePhone />

                                    <input
                                        className="participantInput"
                                        value={
                                            form.phone
                                        }
                                        onChange={(
                                            event
                                        ) =>
                                            update(
                                                "phone",
                                                event.target
                                                    .value
                                            )
                                        }
                                        placeholder="+52 662 000 0000"
                                    />
                                </div>
                            </label>


                            <label className="participantField participantField--wide">
                                <span>
                                    Correo electrónico
                                </span>

                                <div className="participantInputWrap">
                                    <HiOutlineMail />

                                    <input
                                        className="participantInput"
                                        type="email"
                                        value={
                                            form.email
                                        }
                                        onChange={(
                                            event
                                        ) =>
                                            update(
                                                "email",
                                                event.target
                                                    .value
                                            )
                                        }
                                        placeholder="correo@ejemplo.com"
                                    />
                                </div>
                            </label>

                        </div>
                    </section>


                    {/* ACADEMIC */}

                    <section className="participantNewSection">

                        <header className="participantNewSection__header">
                            <div className="participantNewSection__icon">
                                <HiOutlineAcademicCap />
                            </div>

                            <div>
                                <h3>
                                    Información académica
                                </h3>

                                <p>
                                    Esta sección cambia según el tipo
                                    de participante.
                                </p>
                            </div>
                        </header>


                        <div className="participantNewGrid">

                            <div className="participantField">
                                <span>
                                    ¿Es estudiante?
                                </span>

                                <div className="participantSegmented">

                                    <button
                                        type="button"
                                        className={
                                            form.isStudent
                                                ? "is-selected"
                                                : ""
                                        }
                                        onClick={() =>
                                            update(
                                                "isStudent",
                                                true
                                            )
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
                                        onClick={() => {
                                            update(
                                                "isStudent",
                                                false
                                            );

                                            update(
                                                "academicLevel",
                                                "NOT_APPLICABLE"
                                            );

                                            update(
                                                "isITHStudent",
                                                false
                                            );
                                        }}
                                    >
                                        No
                                    </button>

                                </div>
                            </div>


                            {form.isStudent && (
                                <label className="participantField">
                                    <span>
                                        Nivel
                                    </span>

                                    <select
                                        className="participantSelect"
                                        value={
                                            form.academicLevel
                                        }
                                        onChange={(
                                            event
                                        ) => {
                                            update(
                                                "academicLevel",
                                                event.target
                                                    .value
                                            );

                                            if (
                                                event.target
                                                    .value ===
                                                "HIGH_SCHOOL"
                                            ) {
                                                update(
                                                    "isITHStudent",
                                                    false
                                                );
                                            }
                                        }}
                                    >
                                        <option value="HIGH_SCHOOL">
                                            Preparatoria
                                        </option>

                                        <option value="UNIVERSITY">
                                            Universidad
                                        </option>
                                    </select>
                                </label>
                            )}


                            {form.isStudent &&
                                form.academicLevel ===
                                    "UNIVERSITY" && (
                                    <div className="participantField">
                                        <span>
                                            ¿Pertenece al ITH?
                                        </span>

                                        <div className="participantSegmented">

                                            <button
                                                type="button"
                                                className={
                                                    form.isITHStudent
                                                        ? "is-selected"
                                                        : ""
                                                }
                                                onClick={() =>
                                                    update(
                                                        "isITHStudent",
                                                        true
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
                                                onClick={() =>
                                                    update(
                                                        "isITHStudent",
                                                        false
                                                    )
                                                }
                                            >
                                                No
                                            </button>

                                        </div>
                                    </div>
                                )}


                            {form.isStudent &&
                            form.isITHStudent ? (
                                <>
                                    <label className="participantField">
                                        <span>
                                            Número de control *
                                        </span>

                                        <input
                                            className="participantInput participantInput--plain"
                                            value={
                                                form.controlNumber
                                            }
                                            onChange={(
                                                event
                                            ) =>
                                                update(
                                                    "controlNumber",
                                                    event.target
                                                        .value
                                                )
                                            }
                                            placeholder="C00000000"
                                        />
                                    </label>


                                    <label className="participantField">
                                        <span>
                                            Semestre *
                                        </span>

                                        <input
                                            className="participantInput participantInput--plain"
                                            type="number"
                                            min="1"
                                            max="20"
                                            value={
                                                form.semester
                                            }
                                            onChange={(
                                                event
                                            ) =>
                                                update(
                                                    "semester",
                                                    event.target
                                                        .value
                                                )
                                            }
                                        />
                                    </label>


                                    <label className="participantField participantField--wide">
                                        <span>
                                            Carrera *
                                        </span>

                                        <select
                                            className="participantSelect"
                                            value={form.career}
                                            onChange={(event) =>
                                                update(
                                                    "career",
                                                    event.target.value
                                                )
                                            }
                                        >
                                            <option value="">
                                                Selecciona una carrera
                                            </option>

                                            <option value="Ingeniería en Sistemas Computacionales">
                                                Ingeniería en Sistemas Computacionales
                                            </option>

                                            <option value="Ingeniería Informática">
                                                Ingeniería Informática
                                            </option>

                                            <option value="Ingeniería Industrial">
                                                Ingeniería Industrial
                                            </option>

                                            <option value="Ingeniería Mecatrónica">
                                                Ingeniería Mecatrónica
                                            </option>

                                            <option value="Ingeniería Mecánica">
                                                Ingeniería Mecánica
                                            </option>

                                            <option value="Ingeniería Electrónica">
                                                Ingeniería Electrónica
                                            </option>

                                            <option value="Ingeniería Eléctrica">
                                                Ingeniería Eléctrica
                                            </option>

                                            <option value="Ingeniería Biomédica">
                                                Ingeniería Biomédica
                                            </option>

                                            <option value="Ingeniería en Gestión Empresarial">
                                                Ingeniería en Gestión Empresarial
                                            </option>

                                            <option value="Ingeniería Aeronáutica">
                                                Ingeniería Aeronáutica
                                            </option>
                                        </select>
                                    </label>
                                </>
                            ) : (
                                form.isStudent && (
                                    <label className="participantField participantField--wide">
                                        <span>
                                            Institución *
                                        </span>

                                        <input
                                            className="participantInput participantInput--plain"
                                            value={
                                                form.institutionName
                                            }
                                            onChange={(
                                                event
                                            ) =>
                                                update(
                                                    "institutionName",
                                                    event.target
                                                        .value
                                                )
                                            }
                                            placeholder="Nombre de la institución"
                                        />
                                    </label>
                                )
                            )}

                        </div>
                    </section>


                    {/* NOTES */}

                    <section className="participantNewSection participantNewSection--last">

                        <header className="participantNewSection__header">
                            <div className="participantNewSection__icon">
                                <HiOutlineDocumentText />
                            </div>

                            <div>
                                <h3>
                                    Notas
                                </h3>

                                <p>
                                    Información interna opcional.
                                </p>
                            </div>
                        </header>

                        <label className="participantField">
                            <textarea
                                className="participantTextarea"
                                value={
                                    form.notes
                                }
                                onChange={(
                                    event
                                ) =>
                                    update(
                                        "notes",
                                        event.target
                                            .value
                                    )
                                }
                                placeholder="Agregar nota administrativa..."
                            />
                        </label>

                    </section>

                </div>


                {/* ======================================
                    RIGHT SIDEBAR
                ====================================== */}

                <aside className="participantNewAside">

                    {/* PACKAGE */}

                    <section className="participantSideCard">

                        <header className="participantSideCard__header">
                            <div>
                                <span>
                                    REGISTRO
                                </span>

                                <h3>
                                    Paquete
                                </h3>
                            </div>

                            <div className="participantSideCard__icon">
                                <HiOutlineReceiptTax />
                            </div>
                        </header>


                        <label className="participantField">
                            <span>
                                Paquete seleccionado
                            </span>

                            <select
                                className="participantSelect"
                                value={
                                    form.packageId
                                }
                                onChange={(
                                    event
                                ) =>
                                    choosePackage(
                                        event.target
                                            .value
                                    )
                                }
                            >
                                {packages.data?.map(
                                    (item) => (
                                        <option
                                            key={
                                                item.id
                                            }
                                            value={
                                                item.id
                                            }
                                        >
                                            {
                                                item.name
                                            } · $
                                            {
                                                item.price
                                            }
                                        </option>
                                    )
                                )}
                            </select>
                        </label>


                        {selectedPackage && (
                            <div className="participantPackageSummary">

                                <div>
                                    <span>
                                        Paquete
                                    </span>

                                    <strong>
                                        {
                                            selectedPackage.name
                                        }
                                    </strong>
                                </div>

                                <div className="participantPackageSummary__price">
                                    <span>
                                        Total
                                    </span>

                                    <strong>
                                        $
                                        {Number(
                                            selectedPackage.price
                                        ).toLocaleString(
                                            "es-MX"
                                        )}
                                    </strong>
                                </div>

                            </div>
                        )}

                    </section>


                    {/* PAYMENT */}

                    <section className="participantSideCard participantSideCard--payment">

                        <header className="participantSideCard__header">
                            <div>
                                <span>
                                    PAGO
                                </span>

                                <h3>
                                    Información de pago
                                </h3>
                            </div>

                            <div className="participantSideCard__icon">
                                <HiOutlineCash />
                            </div>
                        </header>


                        <div className="participantPaymentGrid">

                            <label className="participantField">
                                <span>
                                    Importe
                                </span>

                                <div className="participantMoneyInput">
                                    <span>
                                        $
                                    </span>

                                    <input
                                        type="number"
                                        min="0"
                                        step="0.01"
                                        value={
                                            form.paymentAmount
                                        }
                                        onChange={(
                                            event
                                        ) =>
                                            update(
                                                "paymentAmount",
                                                event.target
                                                    .value
                                            )
                                        }
                                    />
                                </div>
                            </label>


                            <label className="participantField">
                                <span>
                                    Método
                                </span>

                                <select
                                    className="participantSelect"
                                    value={
                                        form.paymentMethod
                                    }
                                    onChange={(
                                        event
                                    ) =>
                                        update(
                                            "paymentMethod",
                                            event.target
                                                .value
                                        )
                                    }
                                >
                                    <option value="BANK_TRANSFER">
                                        Transferencia
                                    </option>

                                    <option value="CASH">
                                        Efectivo
                                    </option>

                                    <option value="OTHER">
                                        Otro
                                    </option>
                                </select>
                            </label>


                            <label className="participantField">
                                <span>
                                    Estado
                                </span>

                                <select
                                    className="participantSelect"
                                    value={
                                        form.paymentStatus
                                    }
                                    onChange={(
                                        event
                                    ) =>
                                        update(
                                            "paymentStatus",
                                            event.target
                                                .value
                                        )
                                    }
                                >
                                    <option value="CONFIRMED">
                                        Confirmado
                                    </option>

                                    <option value="REPORTED">
                                        Reportado
                                    </option>

                                    <option value="PENDING">
                                        Pendiente
                                    </option>
                                </select>
                            </label>


                            <label className="participantField">
                                <span>
                                    Referencia
                                </span>

                                <input
                                    className="participantInput participantInput--plain"
                                    value={
                                        form.paymentReference
                                    }
                                    onChange={(
                                        event
                                    ) =>
                                        update(
                                            "paymentReference",
                                            event.target
                                                .value
                                        )
                                    }
                                    placeholder="Opcional"
                                />
                            </label>


                            <label className="participantField">
                                <span>
                                    Notas del pago
                                </span>

                                <textarea
                                    className="participantTextarea participantTextarea--small"
                                    value={
                                        form.paymentNotes
                                    }
                                    onChange={(
                                        event
                                    ) =>
                                        update(
                                            "paymentNotes",
                                            event.target
                                                .value
                                        )
                                    }
                                    placeholder="Observaciones..."
                                />
                            </label>

                        </div>


                        <div className="participantPaymentSummary">

                            <div>
                                <HiOutlineCreditCard />

                                <span>
                                    Método
                                </span>

                                <strong>
                                    {
                                        paymentMethodLabel
                                    }
                                </strong>
                            </div>


                            <div>
                                <HiCheck />

                                <span>
                                    Estado
                                </span>

                                <strong
                                    className={`participantPaymentStatus participantPaymentStatus--${form.paymentStatus.toLowerCase()}`}
                                >
                                    {
                                        paymentStatusLabel
                                    }
                                </strong>
                            </div>

                        </div>


                        {form.paymentStatus ===
                            "CONFIRMED" && (
                            <div className="participantPaymentNotice">
                                <HiCheck />

                                <p>
                                    Al guardar, el participante
                                    quedará confirmado y su carnet
                                    podrá activarse.
                                </p>
                            </div>
                        )}

                    </section>


                    {/* ACTIONS */}

                    <div className="participantNewActions">

                        <button
                            type="button"
                            className="participantSaveButton"
                            disabled={
                                loading ||
                                !form.firstName.trim() ||
                                !form.lastName.trim() ||
                                !form.phone.trim() ||
                                !form.packageId
                            }
                            onClick={() =>
                                void submit(false)
                            }
                        >
                            {loading ? (
                                <span>
                                    Guardando participante…
                                </span>
                            ) : (
                                <>
                                    <span className="participantSaveButton__icon">
                                        <HiCheck />
                                    </span>

                                    <span className="participantSaveButton__text">
                                        <strong>
                                            Guardar participante
                                        </strong>

                                        <small>
                                            Crear registro y guardar información
                                        </small>
                                    </span>
                                </>
                            )}
                        </button>


                        {possibleDuplicate && (
                            <button
                                type="button"
                                className="participantDuplicateButton"
                                disabled={loading}
                                onClick={() =>
                                    void submit(true)
                                }
                            >
                                Crear de todas formas
                            </button>
                        )}


                        <button
                            type="button"
                            className="participantCancelButton"
                            onClick={() =>
                                navigate(
                                    "/admin/participants"
                                )
                            }
                        >
                            Cancelar registro
                        </button>

                    </div>

                </aside>

            </div>


            {error && (
                <div className="participantFormAlert participantFormAlert--error">
                    {error}
                </div>
            )}


            {possibleDuplicate && (
                <div className="participantFormAlert participantFormAlert--warning">
                    <strong>
                        Posible duplicado.
                    </strong>

                    <span>
                        Verifica los datos antes de
                        continuar.
                    </span>
                </div>
            )}

        </div>
    );
}