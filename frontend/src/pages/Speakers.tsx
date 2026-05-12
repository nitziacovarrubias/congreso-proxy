import React, { useMemo, useRef, useState, useEffect } from "react";
import "../components/Speakers/Speakers.css";
import MoreSpeakers from "../components/Speakers/MoreSpeakers";

import kurtImg from "../assets/speakers/kurt.jpeg";
import manuelImg from "../assets/speakers/manuel.jpeg";
import yilenImg from '../assets/speakers/yilen.jpeg';

type Speaker = {
    name: string;
    role: string;
    company: string;
    img: string;
    link?: string;
};

export default function SpeakersSection() {
    const wik = (fileName: string, width = 900) =>
        `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(fileName)}?width=${width}`;

    
    const avatarPlaceholder = (name: string) =>
    `data:image/svg+xml;utf8,${encodeURIComponent(`
        <svg xmlns="http://www.w3.org/2000/svg" width="600" height="600" viewBox="0 0 600 600">
            <rect width="600" height="600" fill="#f3f0ff"/>
            <circle cx="300" cy="220" r="92" fill="#d8ccff"/>
            <rect x="140" y="340" width="320" height="150" rx="75" fill="#d8ccff"/>
            <text x="300" y="560" text-anchor="middle" font-family="Arial, sans-serif" font-size="34" fill="#4c1d95">${name}</text>
        </svg>
    `)}`;

    const speakers = useMemo<Speaker[]>(
        () => [
            {
                name: "Kurt Yañez",
                role: "",
                company: "Conferencista",
                img: kurtImg,
                link: "#",
            },
            // {
            //     name: "Loida Yahuaca",
            //     role: "Tallerista",
            //     company: "Storytelling Disruptivo",
            //     img: avatarPlaceholder("Loida Yahuaca"),
            //     link: "#",
            // },
            // {
            //     name: "Alejandro Rivera",
            //     role: "Tallerista",
            //     company: "Storytelling Disruptivo",
            //     img: avatarPlaceholder("Alejandro Rivera"),
            //     link: "#",
            // },
            // {
            //     name: "Tadeo Zamora",
            //     role: "Tallerista",
            //     company: "ReactJS",
            //     img: avatarPlaceholder("Tadeo Zamora"),
            //     link: "#",
            // },
            // {
            //     name: "Luis Altobeli",
            //     role: "Tallerista",
            //     company: "Sistemas Distribuidos AWS",
            //     img: avatarPlaceholder("Luis Altobeli"),
            //     link: "#",
            // },
            // {
            //     name: "Julio Waissman",
            //     role: "Tallerista",
            //     company: "Keras y Redes Neuronales",
            //     img: avatarPlaceholder("Julio Waissman"),
            //     link: "#",
            // },
            // {
            //     name: "Mauricio Velázquez",
            //     role: "Tallerista",
            //     company: "Arquitectura de Decisiones",
            //     img: avatarPlaceholder("Mauricio Velázquez"),
            //     link: "#",
            // },
            // {
            //     name: "Eduardo Díaz Almada",
            //     role: "Panelista",
            //     company: "Panel de egresados",
            //     img: avatarPlaceholder("Eduardo Díaz Almada"),
            //     link: "#",
            // },
            {
                name: "Manuel Correa Martínez",
                role: "",
                company: "Conferencista",
                img: manuelImg,
                link: "#",
            },
            {
                name: "Yilen Gómez Maqueo",
                role: "",
                company: "Conferencista",
                img: yilenImg,
                link: "#",
            },
            {
                name: "Fernanda Ochoa",
                role: "",
                company: "Conferencista",
                img: avatarPlaceholder("Fernanda Ochoa"),
                link: "#",
            },
        ],
        []
    );

    const initialActive = Math.floor((speakers.length - 1) / 2);
    const [active, setActive] = useState(initialActive);
    const trackRef = useRef(null);

    const clamp = (n, a, b) => Math.max(a, Math.min(b, n));

    const go = (idx) => setActive(clamp(idx, 0, speakers.length - 1));

    useEffect(() => {
        const onKey = (e) => {
            if (e.key === "ArrowLeft") go(active - 1);
            if (e.key === "ArrowRight") go(active + 1);
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [active]);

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

                                    <a className="speakerCard__link" href={sp.link} onClick={(e) => e.stopPropagation()}>
                                        in
                                    </a>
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
