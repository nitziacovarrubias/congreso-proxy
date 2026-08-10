import { useMemo } from "react";
import "./MoreSpeakers.css";
import { FaLinkedin } from "react-icons/fa6";
type MoreSpeaker = {
    name: string; 
    role: string;
    company: string;
    initials: string;
};

export default function MoreSpeakers() {
    const moreSpeakers = useMemo<MoreSpeaker[]>(
        () => [
            {
                name: "Loida Yahuaca",
                role: "Storytelling Disruptivo",
                company: "",
                initials: "LY",
            },
            {
                name: "Alejandro Rivera",
                role: "Storytelling Disruptivo",
                company: "",
                initials: "AR",
            },
            {
                name: "Tadeo Zamora",
                role: "ReactJS",
                company: "",
                initials: "TZ",
            },
            {
                name: "Luis Altobeli",
                role: "Sistemas Distribuidos AWS",
                company: "",
                initials: "LA",
            },
            {
                name: "Julio Waissman",
                role: "Keras y Redes Neuronales",
                company: "",
                initials: "JW",
            },
            {
                name: "Mauricio Velázquez",
                role: "Arquitectura de Decisiones",
                company: "",
                initials: "MV",
            },
            {
                name: "Eduardo Díaz Almada",
                role: "Panel de egresados",
                company: "",
                initials: "ED",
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
                            <div className="moreSpeakers__rowBtn">
                                <div className="moreSpeakers__left">
                                    <span className="moreSpeakers__thumb" aria-hidden="true">{sp.initials}</span>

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
                                        href={sp.link ?? "https://www.linkedin.com/in/..."}
                                        onClick={(e) => e.stopPropagation()}
                                        aria-label={`LinkedIn de ${sp.name}`}
                                        target="_blank"
                                    >
                                        <FaLinkedin />
                                    </a>
                                </div>
                            </div>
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