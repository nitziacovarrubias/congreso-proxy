import React, { useMemo } from "react";
import "./MoreSpeakers.css";

type MoreSpeaker = {
    name: string; 
    role: string;
    company: string;
    img: string;
    link?: string;
};

type Props = {
    onSelect?: (index: number) => void;
};

export default function MoreSpeakers({ onSelect }: Props) {
    const moreSpeakers = useMemo<MoreSpeaker[]>(
        () => [
            {
                name: "Loida Yahuaca",
                role: "Storytelling Disruptivo",
                company: "",
                img: "",
                link: "#",
            },
            {
                name: "Alejandro Rivera",
                role: "Storytelling Disruptivo",
                company: "",
                img: "",
                link: "#",
            },
            {
                name: "Tadeo Zamora",
                role: "ReactJS",
                company: "",
                img: "",
                link: "#",
            },
            {
                name: "Luis Altobeli",
                role: "Sistemas Distribuidos AWS",
                company: "",
                img: "",
                link: "#",
            },
            {
                name: "Julio Waissman",
                role: "Keras y Redes Neuronales",
                company: "",
                img: "",
                link: "#",
            },
            {
                name: "Mauricio Velázquez",
                role: "Arquitectura de Decisiones",
                company: "",
                img: "",
                link: "#",
            },
            {
                name: "Eduardo Díaz Almada",
                role: "Panel de egresados",
                company: "",
                img: "",
                link: "#",
            },
        ],
        []
    );

    const splitName = (full: string) => {
        const parts = full.trim().split(" ");
        const first = parts.shift() ?? "";
        const last = parts.join(" ");
        return { first, last };
    };

    return (
        <section id="moreSpeakers" className="moreSpeakers" aria-label="Más conferencistas">
            <p className="moreSpeakers__label">Más conferencistas</p>

            <ul className="moreSpeakers__list">
                {moreSpeakers.map((sp, i) => {
                    const { first, last } = splitName(sp.name);

                    return (
                        <li key={`${sp.name}-${i}`} className="moreSpeakers__row">
                            <button
                                type="button"
                                className="moreSpeakers__rowBtn"
                                onClick={() => onSelect?.(i)}
                            >
                                <div className="moreSpeakers__left">
                                    <span className="moreSpeakers__thumb" aria-hidden="true">
                                        <img src={sp.img} alt="" loading="lazy" />
                                    </span>

                                    <span className="moreSpeakers__name">
                                        <span className="moreSpeakers__first">{first}</span>{" "}
                                        <span className="moreSpeakers__last">{last}</span>
                                    </span>
                                </div>

                                <div className="moreSpeakers__right">
                                    <div className="moreSpeakers__meta">
                                        <span className="moreSpeakers__company">{sp.company}</span>
                                        <span className="moreSpeakers__role">{sp.role}</span>
                                    </div>

                                    <a
                                        className="moreSpeakers__in"
                                        href={sp.link ?? "#"}
                                        onClick={(e) => e.stopPropagation()}
                                        aria-label={`LinkedIn de ${sp.name}`}
                                    >
                                        in
                                    </a>
                                </div>
                            </button>
                        </li>
                    );
                })}
            </ul>

            <p className="moreSpeakers__foot">
                Pronto anunciaremos más conferencistas.
            </p>
        </section>
    );
}
