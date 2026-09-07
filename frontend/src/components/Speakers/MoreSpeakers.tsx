import { useMemo } from "react";
import "./MoreSpeakers.css";
import { FaInstagram, FaLinkedin } from "react-icons/fa6";

type MoreSpeaker = {
    name: string;
    role: string;
    company: string;
    initials: string;
    link: string;
    linkType?: "linkedin" | "instagram";
};

export default function MoreSpeakers() {
    const moreSpeakers = useMemo<MoreSpeaker[]>(
        () => [
            {
                name: "Loida Yahuaca",
                role: "Storytelling Disruptivo",
                company: "",
                initials: "LY",
                link: "https://www.linkedin.com/in/loida-yahuaca-1b39a41b5/",
            },
            {
                name: "Alejandro Rivera",
                role: "Storytelling Disruptivo",
                company: "",
                initials: "AR",
                link: "https://www.instagram.com/alex.riveram_",
                linkType: "instagram",
            },
            {
                name: "Tadeo Zamora",
                role: "ReactJS",
                company: "",
                initials: "TZ",
                link: "https://www.linkedin.com/in/tadeo-fernando-zamora-figueroa-657b46115/",
            },
            {
                name: "Luis Altobeli",
                role: "Sistemas Distribuidos AWS",
                company: "",
                initials: "LA",
                link: "https://www.linkedin.com/in/luis-altobeli-ramirez/",
            },
            {
                name: "Julio Waissman",
                role: "Keras y Redes Neuronales",
                company: "",
                initials: "JW",
                link: "https://www.linkedin.com/in/",
            },
            {
                name: "Gabriel Salcido",
                role: "Habilidades Blandas",
                company: "",
                initials: "MV",
                link: "https://www.linkedin.com/in/",
            },
            {
                name: "José Pablo Ibarra",
                role: "Visión por Computadora: Cómo observa una IA — Detección de objetos en tiempo real",
                company: "",
                initials: "JI",
                link: "https://mx.linkedin.com/company/pinnacle-aerospace-inc",
            },
            {
                name: "José Alberto Leyva",
                role: "Visión por Computadora: Cómo observa una IA — Detección de objetos en tiempo real",
                company: "",
                initials: "JL",
                link: "https://mx.linkedin.com/company/pinnacle-aerospace-inc",
            },
            {
                name: "Raúl Armenta",
                role: "Ethical Hacking",
                company: "",
                initials: "RA",
                link: "https://mx.linkedin.com/company/compuproveedores",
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
            <p className="moreSpeakers__label">Más talleristas</p>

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
                                        href={sp.link}
                                        onClick={(e) => e.stopPropagation()}
                                        aria-label={
                                            sp.linkType === "instagram"
                                                ? `Instagram de ${sp.name}`
                                                : `LinkedIn de ${sp.company || sp.name}`
                                        }
                                        target="_blank"
                                        rel="noopener noreferrer"
                                    >
                                        {sp.linkType === "instagram" ? (
                                            <FaInstagram />
                                        ) : (
                                            <FaLinkedin />
                                        )}
                                    </a>
                                </div>
                            </div>
                        </li>
                    );
                })}
            </ul>

            <p className="moreSpeakers__foot">
                Pronto anunciaremos más invitados.
            </p>
        </section>
    );
}