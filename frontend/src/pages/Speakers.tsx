import React, { useCallback, useMemo, useRef, useState, useEffect } from "react";
import "../components/Speakers/Speakers.css";
import MoreSpeakers from "../components/Speakers/MoreSpeakers";
import { FaLinkedin, FaInstagram } from "react-icons/fa6";
import { FaUniversity } from "react-icons/fa";
import kurtImg from "../assets/speakers/kurt.jpeg";
import manuelImg from "../assets/speakers/manuel.jpeg";
import yilenImg from '../assets/speakers/yilen.jpeg';
import alejandroImg from '../assets/speakers/alejandro_estrella.jpeg';
import fernandaImg from '../assets/speakers/fernanda_ochoa.jpeg';
import jesusImg from '../assets/speakers/jesus_eduardo.jpeg'
import helenaImg from '../assets/speakers/HelenaNoyola.jpg'
import emmaImg from '../assets/speakers/EmmaMuller.jpg'
import luicaImg from "../assets/speakers/luica_larios.jpeg";
import karinaImg from "../assets/speakers/karina_lerma.jpeg";
import arnulfoImg from "../assets/speakers/arnulfo_ochoa.jpeg";

type Speaker = {
    name: string;
    role: string;
    company: string;
    img: string;
    link?: string;
    linkType?: "linkedin" | "instagram" | "unam";
};

export default function SpeakersSection() {
    const speakers = useMemo<Speaker[]>(
        () => [
            {
                name: "Kurt Yañez",
                role: "",
                company: "Conferencista",
                img: kurtImg,
                link: "https://www.linkedin.com/in/kurtyanez/",
                linkType: "linkedin",
            },
            {
                name: "Manuel Correa Martínez",
                role: "",
                company: "Conferencista",
                img: manuelImg,
                link: "https://www.linkedin.com/in/manuel-correa-519854252/",
                linkType: "linkedin",
            },
            {
                name: "Yilen Gómez Maqueo",
                role: "",
                company: "Conferencista",
                img: yilenImg,
                link: "https://astronomia.unam.mx/comunidad/yilen-gomez-maqueo-chew/",
                linkType: "unam",
            },
            {
                name: "Fernanda Ochoa",
                role: "",
                company: "Conferencista",
                img: fernandaImg,
                link: "https://www.linkedin.com/in/fernandaochoa8/",
                linkType: "linkedin",
            },
            {
                name: "Alejandro Estrella Balderrama",
                role: "",
                company: "Conferencista",
                img: alejandroImg,
                link: "https://www.linkedin.com/in/alejandro-estrella-balderrama-8032b5289/",
                linkType: "linkedin",
            },
            {
                name: "Jesús Eduardo Díaz Almada",
                role: "",
                company: "Panelista",
                img: jesusImg,
                link: "https://www.linkedin.com/in/...",
                linkType: "linkedin",
            },
            {
                name: "Emma Müller",
                role: "",
                company: "Conferencista",
                img: emmaImg,
                link: "https://www.linkedin.com/in/emma-m%C3%BCller-275043282/",
                linkType: "linkedin",
            },
            {
                name: "Helena Noyola",
                role: "",
                company: "Conferencista",
                img: helenaImg,
                link: "https://www.linkedin.com/in/helenanoyola/",
                linkType: "linkedin",
            },
            {
                name: "Luica Larios",
                role: "",
                company: "Conferencista",
                img: luicaImg,
            },
            {
                name: "Karina Lerma",
                role: "",
                company: "Panelista",
                img: karinaImg,
            },
            {
                name: "Arnulfo Ochoa",
                role: "",
                company: "Panelista",
                img: arnulfoImg,
            },
        ],
        []
    );

    const initialActive = Math.floor((speakers.length - 1) / 2);
    const [active, setActive] = useState(initialActive);
    const trackRef = useRef(null);

    const clamp = (n, a, b) => Math.max(a, Math.min(b, n));

    const go = useCallback(
        (idx: number) => setActive(clamp(idx, 0, speakers.length - 1)),
        [speakers.length],
    );

    useEffect(() => {
        const onKey = (e) => {
            if (e.key === "ArrowLeft") go(active - 1);
            if (e.key === "ArrowRight") go(active + 1);
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [active, go]);

    return (
        <section id="conferencistas" className="speakers">
            <header className="speakers__header">
                <div className="speakers__kicker">CONFERENCISTAS</div>

                <div className="speakers__titleWrap">
                    <h2 className="speakers__title">Expertos invitados</h2>
                    <p className="speakers__subtitle">
                    Referentes de la industria que compartirán su experiencia, aprendizajes clave y
                    tendencias que están definiendo el futuro de la tecnología.
                    </p>
                </div>
            </header>

            <div className="speakers__stage">
                <div className="speakers__fade speakers__fade--left" />
                <div className="speakers__fade speakers__fade--right" />

                <div ref={trackRef} className="speakers__track" role="list">
                    {speakers.map((sp, i) => {
                        const offset = i - active;
                        const abs = Math.abs(offset);
                        const isActive = offset === 0;
                        const dir = Math.sign(offset); 

                        const X = [0, 420, 660, 820, 960]; 
                        const x = dir * (X[abs] ?? 1100);

                        const rotY = dir * (abs === 0 ? 0 : 16 + (abs - 1) * 3); 
                        const rotZ = dir * (abs === 0 ? 0 : 0.6);         
                        const y = abs === 0 ? 0 : abs * 6;                      

                        const scale = isActive ? 1.05 : 0.98 - abs * 0.025;
                        const opacity = 1;

                        const zIndex = 100 - abs * 10 + (dir === -1 ? 1 : 0);

                        const pointerEvents = abs <= 4 ? "auto" : "none";

                        const style: React.CSSProperties = {
                            transform: `translate(-50%, -50%) translateX(${x}px) translateY(${y}px) rotateY(${rotY}deg) rotateZ(${rotZ}deg) scale(${scale})`,
                            opacity,
                            zIndex,
                            pointerEvents,
                        };

                        return (
                            <article
                                key={sp.name}
                                className={`speakerCard ${isActive ? "is-active" : ""}`}
                                style={style}
                                role="listitem"
                                onClick={() => go(i)}
                                tabIndex={0}
                                onKeyDown={(e) => e.key === "Enter" && go(i)}
                                aria-label={`${sp.name}, ${sp.role} en ${sp.company}`}
                            >
                                <div className="speakerCard__top">
                                    <div className="speakerCard__name">
                                        <span className="speakerCard__first">{sp.name.split(" ")[0]}</span>{" "}
                                        <span className="speakerCard__last">{sp.name.split(" ").slice(1).join(" ")}</span>
                                    </div>
                                </div>

                                <div className="speakerCard__panel">
                                    <div className="speakerCard__photoWindow">
                                        <img className="speakerCard__photo" src={sp.img} alt={sp.name} />
                                    </div>
                                </div>

                                <div className="speakerCard__footer">
                                    <div className="speakerCard__meta">
                                        <div className="speakerCard__company">{sp.company}</div>
                                        <div className="speakerCard__role">{sp.role}</div>
                                    </div>

                                    {sp.link && (
                                        <a
                                            className="speakerCard__linkedin"
                                            href={sp.link}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            onClick={(e) => e.stopPropagation()}
                                            aria-label={
                                                sp.linkType === "instagram"
                                                    ? `Instagram de ${sp.name}`
                                                    : sp.linkType === "unam"
                                                    ? `Perfil de ${sp.name} en la UNAM`
                                                    : `LinkedIn de ${sp.name}`
                                            }
                                        >
                                            {sp.linkType === "instagram" ? (
                                                <FaInstagram />
                                            ) : sp.linkType === "unam" ? (
                                                <FaUniversity />
                                            ) : (
                                                <FaLinkedin />
                                            )}
                                        </a>
                                    )}
                                </div>
                            </article>

                        );
                    })}
                </div>
            </div>

            <div className="speakers__nav" aria-label="Navegación de conferencistas">
                <button
                    className="speakers__navBtn"
                    onClick={() => go(active - 1)}
                    disabled={active === 0}
                    aria-label="Anterior"
                >
                    ←
                </button>

                <div className="speakers__dots" aria-label="Indicadores">
                    {speakers.map((_, i) => (
                        <button
                            key={i}
                            className={`dot ${i === active ? "is-active" : ""}`}
                            onClick={() => go(i)}
                            aria-label={`Ir al conferencista ${i + 1}`}
                        />
                    ))}
                </div>

                <button
                    className="speakers__navBtn"
                    onClick={() => go(active + 1)}
                    disabled={active === speakers.length - 1}
                    aria-label="Siguiente"
                >
                    →
                </button>
            </div>
            <MoreSpeakers />
        </section>
    );
}
