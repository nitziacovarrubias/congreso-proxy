import { useEffect, useMemo, useRef, useState } from "react";
import type { MouseEvent } from "react";
import "./MoreSpeakers.css";
import { FaInstagram, FaLinkedin } from "react-icons/fa6";
import { HiOutlineXMark } from "react-icons/hi2";

type SocialLink = {
    name: string;
    url: string;
    type: "linkedin" | "instagram";
};

type MoreSpeaker = {
    names: string[];
    role: string;
    initials: string;
    links: SocialLink[];
};

export default function MoreSpeakers() {
    const [selectedSpeaker, setSelectedSpeaker] =
        useState<MoreSpeaker | null>(null);

    const dialogRef = useRef<HTMLDialogElement>(null);

    const moreSpeakers = useMemo<MoreSpeaker[]>(
        () => [
            {
                names: ["Luis Altobeli"],
                role: "Cómo construimos una plataforma real de pedidos de café en AWS",
                initials: "LA",
                links: [
                    {
                        name: "Luis Altobeli",
                        url: "https://www.linkedin.com/in/luis-altobeli-ramirez/",
                        type: "linkedin",
                    },
                ],
            },
            {
                names: ["Tadeo Zamora"],
                role: "React Básico + Bonus de IA",
                initials: "TZ",
                links: [
                    {
                        name: "Tadeo Zamora",
                        url: "https://www.linkedin.com/in/tadeo-fernando-zamora-figueroa-657b46115/",
                        type: "linkedin",
                    },
                ],
            },
            {
                names: [
                    "Loida Yahuaca",
                    "Alejandro Rivera",
                ],
                role: "Storytelling Disruptivo",
                initials: "LY",
                links: [
                    {
                        name: "Alejandro Rivera",
                        url: "https://www.instagram.com/alex.riveram_",
                        type: "instagram",
                    },
                ],
            },
            {
                names: ["Comité de Ciberseguridad"],
                role: "Ciberseguridad Aplicada: Auditoría de Vulnerabilidades y Respuesta a Incidentes",
                initials: "CS",
                links: [
                    {
                        name: "Comité de Ciberseguridad",
                        url: "https://www.linkedin.com/",
                        type: "linkedin",
                    },
                ],
            },
            {
                names: ["Estudiantes de Ing. en Sistemas"],
                role: "Taller Introductorio y Avanzado de Git: Buenas Prácticas, IA y Eficiencia de Trabajo",
                initials: "ISC",
                links: [
                    {
                        name: "Estudiantes de Ing. en Sistemas",
                        url: "https://www.linkedin.com/",
                        type: "linkedin",
                    },
                ],
            },
            {
                names: ["Raúl Armenta"],
                role: "Ethical Hacking",
                initials: "RA",
                links: [
                    {
                        name: "Compuproveedores",
                        url: "https://mx.linkedin.com/company/compuproveedores",
                        type: "linkedin",
                    },
                ],
            },
            {
                names: [
                    "José Pablo Ibarra",
                    "José Alberto Leyva",
                ],
                role: "Visión por Computadora: Cómo Observa una Inteligencia Artificial — Detección de Objetos en Tiempo Real con YOLO",
                initials: "JI",
                links: [
                    {
                        name: "Pinnacle Aerospace",
                        url: "https://mx.linkedin.com/company/pinnacle-aerospace-inc",
                        type: "linkedin",
                    },
                ],
            },
            {
                names: [
                    "Esmeralda Encinas",
                    "Sofía Gastélum",
                    "Raúl Ynzunza",
                ],
                role: "MySQL: Entendiendo el uso y optimización de caché, bases de datos y procesos en el servidor",
                initials: "EE",
                links: [
                    {
                        name: "Esmeralda Encinas, Sofía Gastélum y Raúl Ynzunza",
                        url: "https://www.linkedin.com/",
                        type: "linkedin",
                    },
                ],
            },
            {
                names: ["Eduardo Villegas"],
                role: "Redes Definidas por Software",
                initials: "EV",
                links: [
                    {
                        name: "Eduardo Villegas",
                        url: "https://www.linkedin.com/",
                        type: "linkedin",
                    },
                ],
            },
        ],
        []
    );

    useEffect(() => {
        const dialog = dialogRef.current;

        if (!dialog) return;

        if (!selectedSpeaker) {
            if (dialog.open) {
                dialog.close();
            }

            return;
        }

        const previousOverflow = document.body.style.overflow;

        document.body.style.overflow = "hidden";

        if (!dialog.open) {
            dialog.showModal();
        }

        return () => {
            document.body.style.overflow = previousOverflow;
        };
    }, [selectedSpeaker]);

    useEffect(() => {
        const handleResize = () => {
            if (window.innerWidth > 780) {
                dialogRef.current?.close();
                setSelectedSpeaker(null);
            }
        };

        window.addEventListener("resize", handleResize);

        return () => {
            window.removeEventListener("resize", handleResize);
        };
    }, []);

    const splitName = (full: string) => {
        const parts = full.trim().split(" ");
        const first = parts.shift() ?? "";
        const last = parts.join(" ");

        return { first, last };
    };

    const getFullName = (speaker: MoreSpeaker) => {
        return speaker.names.join(" & ");
    };

    const openSpeaker = (speaker: MoreSpeaker) => {
        setSelectedSpeaker(speaker);
    };

    const closeSpeaker = () => {
        dialogRef.current?.close();
        setSelectedSpeaker(null);
    };

    const handleDialogClick = (
        event: MouseEvent<HTMLDialogElement>
    ) => {
        if (event.target !== event.currentTarget) return;

        const dialog = event.currentTarget;
        const rect = dialog.getBoundingClientRect();

        const clickedInside =
            event.clientX >= rect.left &&
            event.clientX <= rect.right &&
            event.clientY >= rect.top &&
            event.clientY <= rect.bottom;

        if (!clickedInside) {
            closeSpeaker();
        }
    };

    return (
        <section
            id="moreSpeakers"
            className="moreSpeakers"
            aria-label="Talleristas del Congreso PROXY"
        >
            <p className="moreSpeakers__label">
                Nuestros talleristas
            </p>

            <ul className="moreSpeakers__list">
                {moreSpeakers.map((sp, i) => {
                    const fullName = getFullName(sp);

                    return (
                        <li
                            key={`${fullName}-${i}`}
                            className="moreSpeakers__row"
                        >
                            <div className="moreSpeakers__rowBtn">
                                <div className="moreSpeakers__left">
                                    <span
                                        className="moreSpeakers__thumb"
                                        aria-hidden="true"
                                    >
                                        {sp.initials}
                                    </span>

                                    <span
                                        className={`moreSpeakers__name ${
                                            sp.names.length > 1
                                                ? "moreSpeakers__name--group"
                                                : ""
                                        }`}
                                    >
                                        {sp.names.map((name, index) => {
                                            const { first, last } =
                                                splitName(name);

                                            return (
                                                <span key={name}>
                                                    {index > 0 && (
                                                        <span className="moreSpeakers__separator">
                                                            {" & "}
                                                        </span>
                                                    )}

                                                    <span className="moreSpeakers__first">
                                                        {first}
                                                    </span>{" "}

                                                    <span className="moreSpeakers__last">
                                                        {last}
                                                    </span>
                                                </span>
                                            );
                                        })}
                                    </span>

                                    <button
                                        type="button"
                                        className="moreSpeakers__mobileTrigger"
                                        onClick={() => openSpeaker(sp)}
                                        aria-label={`Ver información del taller de ${fullName}`}
                                        aria-haspopup="dialog"
                                    />
                                </div>

                                <div className="moreSpeakers__right">
                                    <div className="moreSpeakers__meta">
                                        <span className="moreSpeakers__role">
                                            {sp.role}
                                        </span>
                                    </div>

                                    <div className="moreSpeakers__socials">
                                        {sp.links.map((link) => (
                                            <a
                                                key={`${link.name}-${link.url}`}
                                                className="moreSpeakers__in"
                                                href={link.url}
                                                onClick={(e) =>
                                                    e.stopPropagation()
                                                }
                                                aria-label={
                                                    link.type === "instagram"
                                                        ? `Instagram de ${link.name}`
                                                        : link.url ===
                                                            "https://www.linkedin.com/"
                                                          ? "Abrir LinkedIn"
                                                          : `LinkedIn de ${link.name}`
                                                }
                                                title={
                                                    link.type === "instagram"
                                                        ? `Instagram de ${link.name}`
                                                        : `LinkedIn de ${link.name}`
                                                }
                                                target="_blank"
                                                rel="noopener noreferrer"
                                            >
                                                {link.type === "instagram" ? (
                                                    <FaInstagram />
                                                ) : (
                                                    <FaLinkedin />
                                                )}
                                            </a>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        </li>
                    );
                })}
            </ul>

            <p className="moreSpeakers__foot">
                Pronto anunciaremos más invitados.
            </p>

            <dialog
                ref={dialogRef}
                className="moreSpeakers__modal"
                aria-labelledby="moreSpeakers-modal-title"
                aria-describedby="moreSpeakers-modal-description"
                onClose={() => setSelectedSpeaker(null)}
                onClick={handleDialogClick}
            >
                {selectedSpeaker && (
                    <div className="moreSpeakers__modalContent">
                        <div
                            className="moreSpeakers__modalHandle"
                            aria-hidden="true"
                        />

                        <div className="moreSpeakers__modalHeader">
                            <span className="moreSpeakers__modalLabel">
                            </span>

                            <button
                                type="button"
                                className="moreSpeakers__modalClose"
                                onClick={closeSpeaker}
                                aria-label="Cerrar información del taller"
                            >
                                <HiOutlineXMark />
                            </button>
                        </div>

                        <div className="moreSpeakers__modalBody">

                            <p className="moreSpeakers__modalEyebrow">
                                {selectedSpeaker.names.length > 1
                                    ? "Talleristas"
                                    : "Tallerista"}
                            </p>

                            <h2
                                id="moreSpeakers-modal-title"
                                className="moreSpeakers__modalName"
                            >
                                {getFullName(selectedSpeaker)}
                            </h2>

                            <div className="moreSpeakers__modalDivider" />

                            <p className="moreSpeakers__modalSectionLabel">
                                Taller
                            </p>

                            <h3
                                id="moreSpeakers-modal-description"
                                className="moreSpeakers__modalWorkshop"
                            >
                                {selectedSpeaker.role}
                            </h3>
                        </div>

                        <div className="moreSpeakers__modalFooter">
                            <button
                                type="button"
                                className="moreSpeakers__modalButton"
                                onClick={closeSpeaker}
                            >
                                Entendido
                            </button>
                        </div>
                    </div>
                )}
            </dialog>
        </section>
    );
}